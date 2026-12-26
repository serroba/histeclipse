// Giant-impact smoothed-particle hydrodynamics: self-gravitating, differentiated bodies.
//
// Density-energy SPH with grad-h terms, a Wendland C2 kernel, Monaghan viscosity with Balsara's
// switch, the Tillotson equation of state (olivine mantle, iron core; tensile pressure cut off),
// and gravity from an octree with quadrupole moments. Kick-drift-kick with one time step.
//
// Units: Earth radii, Earth masses, G = 1 (so 805.5 s and 7.910 km/s).
//
//   impact <out dir> key=value ...
#include <algorithm>
#include <atomic>
#include <chrono>
#include <cmath>
#include <condition_variable>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <functional>
#include <map>
#include <mutex>
#include <numeric>
#include <random>
#include <string>
#include <thread>
#include <vector>

using std::vector;

// ---- units ----
static const double R_EARTH = 6.371e6, M_EARTH = 5.972e24, GRAV = 6.6743e-11;
static const double T_U = std::sqrt(R_EARTH * R_EARTH * R_EARTH / (GRAV * M_EARTH));  // s
static const double V_U = R_EARTH / T_U;                                  // m/s
static const double U_U = V_U * V_U;                                  // J/kg
static const double D_U = M_EARTH / (R_EARTH * R_EARTH * R_EARTH);                    // kg/m3
static const double P_U = D_U * U_U;                                  // Pa

// ---- threads ----
struct Pool {
  vector<std::thread> threads;
  std::mutex m;
  std::condition_variable go, done;
  std::function<void(int, int)> job;
  std::atomic<int> next{0};
  int count = 0, grain = 1, running = 0;
  uint64_t round = 0;
  bool stop = false;
  explicit Pool(int n) {
    for (int t = 0; t < n - 1; t++)
      threads.emplace_back([this] {
        uint64_t seen = 0;
        for (;;) {
          {
            std::unique_lock<std::mutex> lock(m);
            go.wait(lock, [&] { return stop || round != seen; });
            if (stop) return;
            seen = round;
          }
          work();
          std::unique_lock<std::mutex> lock(m);
          if (--running == 0) done.notify_one();
        }
      });
  }
  void work() {
    for (;;) {
      int a = next.fetch_add(grain);
      if (a >= count) return;
      job(a, std::min(count, a + grain));
    }
  }
  void run(int n, int g, std::function<void(int, int)> f) {
    {
      std::unique_lock<std::mutex> lock(m);
      job = std::move(f);
      count = n;
      grain = g;
      next = 0;
      running = (int)threads.size();
      round++;
    }
    go.notify_all();
    work();
    std::unique_lock<std::mutex> lock(m);
    done.wait(lock, [&] { return running == 0; });
  }
  ~Pool() {
    {
      std::unique_lock<std::mutex> lock(m);
      stop = true;
    }
    go.notify_all();
    for (auto& t : threads) t.join();
  }
};
static Pool* pool;

// ---- Tillotson equation of state ----
struct Material {
  double a, b, u0, rho0, A, B, us, ucv, alpha, beta, cv;
};
// Parameters as tabulated by Reinhardt & Stadel (2017), Table A1: olivine after Marinova et al.
// (2011), iron after Benz et al. (1987). From cgs.
static Material material(double a, double b, double u0, double rho0, double A, double B, double us,
                         double ucv, double al, double be, double cvSI) {
  return {a,         b,         u0 * 1e-4 / U_U, rho0 * 1e3 / D_U, A * 0.1 / P_U, B * 0.1 / P_U,
          us * 1e-4 / U_U, ucv * 1e-4 / U_U, al, be, cvSI / U_U};
}
static const Material MAT[2] = {
    material(0.5, 1.4, 5.5e12, 3.5, 1.31e12, 4.9e11, 4.5e10, 1.5e11, 5, 5, 1100.0),
    material(0.5, 1.5, 9.5e10, 7.86, 1.28e12, 1.05e12, 1.42e10, 8.45e10, 5, 5, 449.0)};

static inline void eos(int mat, double rho, double u, double& P, double& c2) {
  const Material& m = MAT[mat];
  const double eta = rho / m.rho0, mu = eta - 1;
  const double w = u / (m.u0 * eta * eta) + 1;
  double Pc = 0, dr = 0, du = 0;
  const bool hot = eta < 1 && u > m.us;
  if (!hot || u < m.ucv) {
    Pc = (m.a + m.b / w) * u * rho + m.A * mu + m.B * mu * mu;
    du = m.a * rho + m.b * rho / (w * w);
    dr = (m.a + m.b / w) * u + 2 * m.b * u * (w - 1) / (w * w) + (m.A + 2 * m.B * mu) / m.rho0;
  }
  if (hot) {
    const double z = 1 / eta - 1, g = std::exp(-m.alpha * z * z), e = std::exp(-m.beta * z);
    const double inner = m.b * u * rho / w + m.A * mu * e;
    const double Pe = m.a * u * rho + inner * g;
    const double due = m.a * rho + m.b * rho / (w * w) * g;
    const double k = 1 / (eta * eta * m.rho0);
    const double dre = m.a * u +
                       g * (m.b * u / w + 2 * m.b * u * (w - 1) / (w * w) + m.A / m.rho0 * e +
                            m.A * mu * e * m.beta * k) +
                       inner * g * 2 * m.alpha * z * k;
    if (u >= m.ucv) {
      Pc = Pe, du = due, dr = dre;
    } else {
      const double s = (u - m.us) / (m.ucv - m.us);
      const double blend = (Pe - Pc) / (m.ucv - m.us);
      dr = dr + s * (dre - dr);
      du = du + s * (due - du) + blend;
      Pc = Pc + s * (Pe - Pc);
    }
  }
  P = Pc;
  c2 = dr + Pc / (rho * rho) * du;
  if (P < 0) P = 0;  // a fluid cannot pull: tension is cut off
  const double floor = 1e-3;
  if (!(c2 > floor)) c2 = floor;
}

// Energy of the cold curve against density, integrated once.
struct Cold {
  double lo = 0.01, hi = 8;
  int n = 8000;
  vector<double> u[2];
  Cold() {
    for (int k = 0; k < 2; k++) {
      u[k].assign(n + 1, 0);
      const double r0 = MAT[k].rho0;
      double e = 0;
      auto at = [&](double x) { return r0 * x; };
      const int zero = (int)((1 - lo) / (hi - lo) * n);
      for (int i = zero; i < n; i++) {
        const double x = lo + (hi - lo) * (i + 0.5) / n, rho = at(x), mu = x - 1;
        const double w = e / (MAT[k].u0 * x * x) + 1;
        const double P =
            std::max(0.0, (MAT[k].a + MAT[k].b / w) * e * rho + MAT[k].A * mu + MAT[k].B * mu * mu);
        e += P / (rho * rho) * r0 * (hi - lo) / n;
        u[k][i + 1] = e;
      }
    }
  }
  double at(int k, double rho) const {
    const double x = (rho / MAT[k].rho0 - lo) / (hi - lo) * n;
    if (x <= 0) return 0;
    if (x >= n) return u[k][n];
    const int i = (int)x;
    return u[k][i] + (u[k][i + 1] - u[k][i]) * (x - i);
  }
};
static const Cold cold;

// ---- particles ----
struct Particles {
  vector<double> x, y, z, vx, vy, vz, u;
  vector<double> px, py, pz, pu;  // predicted velocity and energy
  vector<double> ax, ay, az, du, phi;
  vector<double> rho, omega, P, c, h, bal, m;
  vector<int> mat, body, id;
  int n = 0;
  void resize(int k) {
    n = k;
    for (auto* v : all()) v->resize(k, 0.0);
    mat.resize(k);
    body.resize(k);
    id.resize(k);
  }
  vector<vector<double>*> all() {
    return {&x, &y, &z, &vx, &vy, &vz, &u, &px, &py, &pz, &pu, &ax, &ay, &az, &du, &phi,
            &rho, &omega, &P, &c, &h, &bal, &m};
  }
  void reorder(const vector<int>& order) {
    vector<double> t(n);
    for (auto* v : all()) {
      for (int i = 0; i < n; i++) t[i] = (*v)[order[i]];
      v->swap(t);
    }
    vector<int> s(n);
    for (auto* v : {&mat, &body, &id}) {
      for (int i = 0; i < n; i++) s[i] = (*v)[order[i]];
      v->swap(s);
    }
  }
};

// ---- octree ----
struct Node {
  double lo[3], hi[3];  // tight bounds
  double com[3], mass, q[6];
  double bmax;  // farthest corner from the centre of mass
  double hmax;
  int first, count;
  int child[8];
  int kids;
};
static const int LEAF = 24;

struct Tree {
  vector<Node> nodes;
  vector<int> leaves;
  vector<uint64_t> keys;
  static uint64_t spread(uint64_t v) {
    v &= 0x1fffff;
    v = (v | v << 32) & 0x1f00000000ffffull;
    v = (v | v << 16) & 0x1f0000ff0000ffull;
    v = (v | v << 8) & 0x100f00f00f00f00full;
    v = (v | v << 4) & 0x10c30c30c30c30c3ull;
    v = (v | v << 2) & 0x1249249249249249ull;
    return v;
  }
  void sort(Particles& p) {
    double lo[3] = {1e30, 1e30, 1e30}, hi[3] = {-1e30, -1e30, -1e30};
    for (int i = 0; i < p.n; i++) {
      const double c[3] = {p.x[i], p.y[i], p.z[i]};
      for (int k = 0; k < 3; k++) lo[k] = std::min(lo[k], c[k]), hi[k] = std::max(hi[k], c[k]);
    }
    const double size = std::max({hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]}) * 1.0001 + 1e-9;
    keys.resize(p.n);
    for (int i = 0; i < p.n; i++)
      keys[i] = spread((uint64_t)((p.x[i] - lo[0]) / size * 2097151)) |
                spread((uint64_t)((p.y[i] - lo[1]) / size * 2097151)) << 1 |
                spread((uint64_t)((p.z[i] - lo[2]) / size * 2097151)) << 2;
    vector<int> order(p.n);
    std::iota(order.begin(), order.end(), 0);
    std::sort(order.begin(), order.end(), [&](int a, int b) { return keys[a] < keys[b]; });
    p.reorder(order);
    std::sort(keys.begin(), keys.end());
  }
  int make(const Particles& p, int first, int count, int level) {
    const int me = (int)nodes.size();
    nodes.emplace_back();
    Node node{};
    node.first = first;
    node.count = count;
    node.kids = 0;
    for (int k = 0; k < 3; k++) node.lo[k] = 1e30, node.hi[k] = -1e30;
    double M = 0, c[3] = {0, 0, 0}, H = 0;
    double Q[6] = {0, 0, 0, 0, 0, 0};
    if (count <= LEAF || level < 0) {
      for (int i = first; i < first + count; i++) {
        const double r[3] = {p.x[i], p.y[i], p.z[i]};
        for (int k = 0; k < 3; k++) {
          node.lo[k] = std::min(node.lo[k], r[k]);
          node.hi[k] = std::max(node.hi[k], r[k]);
          c[k] += p.m[i] * r[k];
        }
        M += p.m[i];
        H = std::max(H, p.h[i]);
      }
      for (double& k : c) k /= M;
      for (int i = first; i < first + count; i++) {
        const double x = p.x[i] - c[0], y = p.y[i] - c[1], z = p.z[i] - c[2];
        const double r2 = x * x + y * y + z * z, w = p.m[i];
        Q[0] += w * (3 * x * x - r2), Q[1] += w * (3 * y * y - r2), Q[2] += w * (3 * z * z - r2);
        Q[3] += w * 3 * x * y, Q[4] += w * 3 * x * z, Q[5] += w * 3 * y * z;
      }
      leaves.push_back(me);
    } else {
      int at = first;
      const int end = first + count;
      while (at < end) {
        const uint64_t oct = keys[at] >> (3 * level);
        const int to = (int)(std::upper_bound(keys.begin() + at, keys.begin() + end,
                                              ((oct + 1) << (3 * level)) - 1) -
                             keys.begin());
        const int kid = make(p, at, to - at, level - 1);
        node.child[node.kids++] = kid;
        at = to;
      }
      for (int j = 0; j < node.kids; j++) {
        const Node& k = nodes[node.child[j]];
        for (int d = 0; d < 3; d++) {
          node.lo[d] = std::min(node.lo[d], k.lo[d]);
          node.hi[d] = std::max(node.hi[d], k.hi[d]);
          c[d] += k.mass * k.com[d];
        }
        M += k.mass;
        H = std::max(H, k.hmax);
      }
      for (double& k : c) k /= M;
      for (int j = 0; j < node.kids; j++) {
        const Node& k = nodes[node.child[j]];
        const double x = k.com[0] - c[0], y = k.com[1] - c[1], z = k.com[2] - c[2];
        const double r2 = x * x + y * y + z * z, w = k.mass;
        Q[0] += k.q[0] + w * (3 * x * x - r2), Q[1] += k.q[1] + w * (3 * y * y - r2);
        Q[2] += k.q[2] + w * (3 * z * z - r2), Q[3] += k.q[3] + w * 3 * x * y;
        Q[4] += k.q[4] + w * 3 * x * z, Q[5] += k.q[5] + w * 3 * y * z;
      }
    }
    node.mass = M;
    node.hmax = H;
    double b = 0;
    for (int d = 0; d < 3; d++) {
      node.com[d] = c[d];
      const double e = std::max(c[d] - node.lo[d], node.hi[d] - c[d]);
      b += e * e;
    }
    node.bmax = std::sqrt(b);
    for (int k = 0; k < 6; k++) node.q[k] = Q[k];
    nodes[me] = node;
    return me;
  }
  void build(Particles& p) {
    sort(p);
    nodes.clear();
    leaves.clear();
    make(p, 0, p.n, 20);
  }
  void refreshH(const Particles& p) {
    for (int i = (int)nodes.size() - 1; i >= 0; i--) {
      Node& k = nodes[i];
      double H = 0;
      if (k.kids == 0)
        for (int j = k.first; j < k.first + k.count; j++) H = std::max(H, p.h[j]);
      else
        for (int j = 0; j < k.kids; j++) H = std::max(H, nodes[k.child[j]].hmax);
      k.hmax = H;
    }
  }
};

// ---- settings ----
struct Settings {
  double eta = 1.2, hmax = 0.25, alpha = 1.5, beta = 3.0, theta = 0.6, eps = 0.02, courant = 0.25;
  bool viscousHeat = true;
} S;

static const float KW = (float)(21.0 / (16.0 * M_PI));

struct Scratch {
  vector<int> idx;
  vector<float> x, y, z, m, vx, vy, vz, h1, pr, rhoi, c, bal, h;
  void clear() { idx.clear(); }
  void size(size_t n) {
    for (auto* v : {&x, &y, &z, &m, &vx, &vy, &vz, &h1, &pr, &rhoi, &c, &bal, &h}) v->resize(n);
  }
};

static void gather(const Tree& t, const Node& g, double reach, bool symmetric, vector<int>& out) {
  int stack[512], top = 0;
  stack[top++] = 0;
  while (top) {
    const Node& k = t.nodes[stack[--top]];
    const double R = symmetric ? std::max(reach, 2 * k.hmax) : reach;
    double d2 = 0;
    for (int d = 0; d < 3; d++) {
      const double e = std::max({0.0, k.lo[d] - g.hi[d], g.lo[d] - k.hi[d]});
      d2 += e * e;
    }
    if (d2 > R * R) continue;
    if (k.kids == 0)
      for (int i = k.first; i < k.first + k.count; i++) out.push_back(i);
    else
      for (int j = 0; j < k.kids; j++) stack[top++] = k.child[j];
  }
}

static void density(Particles& p, Tree& t) {
  pool->run((int)t.leaves.size(), 8, [&](int a, int b) {
    static thread_local Scratch s;
    for (int l = a; l < b; l++) {
      const Node& g = t.nodes[t.leaves[l]];
      double H = 0;
      for (int i = g.first; i < g.first + g.count; i++) H = std::max(H, p.h[i]);
      double reach = 2 * std::min(S.hmax, 1.15 * H);
      const double ox = g.com[0], oy = g.com[1], oz = g.com[2];
      auto load = [&] {
        s.clear();
        gather(t, g, reach, false, s.idx);
        s.size(s.idx.size());
        for (size_t k = 0; k < s.idx.size(); k++) {
          const int j = s.idx[k];
          s.x[k] = (float)(p.x[j] - ox), s.y[k] = (float)(p.y[j] - oy);
          s.z[k] = (float)(p.z[j] - oz), s.m[k] = (float)p.m[j];
          s.vx[k] = (float)p.px[j], s.vy[k] = (float)p.py[j], s.vz[k] = (float)p.pz[j];
        }
      };
      load();
      for (int i = g.first; i < g.first + g.count; i++) {
        const float x = (float)(p.x[i] - ox), y = (float)(p.y[i] - oy), z = (float)(p.z[i] - oz);
        double h = p.h[i], rho = 0, om = 1;
        for (int it = 0; it < 12; it++) {
          if (2 * h > reach) {
            reach = 2 * std::min(S.hmax, h * 1.15);
            load();
          }
          const int n = (int)s.idx.size();
          const float hi = (float)(1 / h);
          float sum = 0, dh = 0;
          const float *X = s.x.data(), *Y = s.y.data(), *Z = s.z.data(), *M = s.m.data();
#pragma clang loop vectorize(enable) interleave(enable)
          for (int k = 0; k < n; k++) {
            const float dx = X[k] - x, dy = Y[k] - y, dz = Z[k] - z;
            const float q = std::sqrt(dx * dx + dy * dy + dz * dz) * hi;
            const float e = std::max(0.0f, 1.0f - 0.5f * q), e3 = e * e * e;
            const float w = e3 * e * (2 * q + 1);
            sum += M[k] * w;
            dh += M[k] * (3 * w - 5 * q * q * e3);  // -(3W + q W') h^4
          }
          const double k3 = KW / (h * h * h);
          rho = k3 * sum;
          const double drdh = -k3 / h * dh;
          const double want = S.eta * std::cbrt(p.m[i] / rho);
          if (want >= S.hmax && h >= S.hmax * 0.9999) {
            h = S.hmax;
            om = 1;
            break;
          }
          om = 1 + h / (3 * rho) * drdh;
          if (!(om > 0.1)) om = 0.1;
          // Newton on h - eta (m/rho)^(1/3).
          double nh = h - (h - want) / om;
          if (!(nh > 0.7 * h)) nh = 0.7 * h;
          if (nh > 1.4 * h) nh = 1.4 * h;
          if (nh > S.hmax) nh = S.hmax;
          if (std::fabs(nh - h) < 3e-3 * h) break;
          h = nh;
        }
        // Divergence and curl, for the viscosity switch.
        const int n = (int)s.idx.size();
        const float hi = (float)(1 / h);
        const float vx = (float)p.px[i], vy = (float)p.py[i], vz = (float)p.pz[i];
        float dv = 0, cx = 0, cy = 0, cz = 0;
        const float *X = s.x.data(), *Y = s.y.data(), *Z = s.z.data(), *M = s.m.data();
        const float *VX = s.vx.data(), *VY = s.vy.data(), *VZ = s.vz.data();
#pragma clang loop vectorize(enable) interleave(enable)
        for (int k = 0; k < n; k++) {
          const float dx = x - X[k], dy = y - Y[k], dz = z - Z[k];
          const float q = std::sqrt(dx * dx + dy * dy + dz * dz) * hi;
          const float e = std::max(0.0f, 1.0f - 0.5f * q);
          const float f = -5.0f * e * e * e * M[k];  // times r vector / h^5
          const float ux = vx - VX[k], uy = vy - VY[k], uz = vz - VZ[k];
          dv += f * (ux * dx + uy * dy + uz * dz);
          cx += f * (uy * dz - uz * dy);
          cy += f * (uz * dx - ux * dz);
          cz += f * (ux * dy - uy * dx);
        }
        const double k5 = KW / (h * h * h * h * h * rho * om);
        const double div = std::fabs(k5 * dv), curl = k5 * std::sqrt(cx * cx + cy * cy + cz * cz);
        double P, c2;
        eos(p.mat[i], rho, p.pu[i], P, c2);
        p.h[i] = h;
        p.rho[i] = rho;
        p.omega[i] = om;
        p.P[i] = P;
        p.c[i] = std::sqrt(c2);
        p.bal[i] = div / (div + curl + 1e-4 * p.c[i] / h);
      }
    }
  });
}

static double forces(Particles& p, Tree& t) {
  static std::mutex m;
  double dtAll = 1e30;
  pool->run((int)t.leaves.size(), 8, [&](int a, int b) {
    static thread_local Scratch s;
    static thread_local vector<float> nx, ny, nz, nm, q0, q1, q2, q3, q4, q5, gx, gy, gz, gm;
    double dtMin = 1e30;
    for (int l = a; l < b; l++) {
      const Node& g = t.nodes[t.leaves[l]];
      const double ox = g.com[0], oy = g.com[1], oz = g.com[2];
      // Hydrodynamics: neighbours within either's reach.
      s.clear();
      double H = 0;
      for (int i = g.first; i < g.first + g.count; i++) H = std::max(H, p.h[i]);
      gather(t, g, 2 * H, true, s.idx);
      const int n = (int)s.idx.size();
      s.size(n);
      for (int k = 0; k < n; k++) {
        const int j = s.idx[k];
        s.x[k] = (float)(p.x[j] - ox), s.y[k] = (float)(p.y[j] - oy), s.z[k] = (float)(p.z[j] - oz);
        s.m[k] = (float)p.m[j];
        s.vx[k] = (float)p.px[j], s.vy[k] = (float)p.py[j], s.vz[k] = (float)p.pz[j];
        s.h1[k] = (float)(1 / p.h[j]), s.h[k] = (float)p.h[j];
        s.pr[k] = (float)(p.P[j] / (p.omega[j] * p.rho[j] * p.rho[j]));
        s.rhoi[k] = (float)p.rho[j], s.c[k] = (float)p.c[j], s.bal[k] = (float)p.bal[j];
      }
      // Gravity: far nodes, near particles.
      nx.clear(), ny.clear(), nz.clear(), nm.clear(), q0.clear(), q1.clear(), q2.clear();
      q3.clear(), q4.clear(), q5.clear(), gx.clear(), gy.clear(), gz.clear(), gm.clear();
      int stack[512], top = 0;
      stack[top++] = 0;
      while (top) {
        const Node& k = t.nodes[stack[--top]];
        double d2 = 0;
        for (int d = 0; d < 3; d++) {
          const double e = std::max({0.0, k.com[d] - g.hi[d], g.lo[d] - k.com[d]});
          d2 += e * e;
        }
        if (d2 * S.theta * S.theta > k.bmax * k.bmax && d2 > 0) {
          nx.push_back((float)(k.com[0] - ox)), ny.push_back((float)(k.com[1] - oy));
          nz.push_back((float)(k.com[2] - oz)), nm.push_back((float)k.mass);
          q0.push_back((float)k.q[0]), q1.push_back((float)k.q[1]), q2.push_back((float)k.q[2]);
          q3.push_back((float)k.q[3]), q4.push_back((float)k.q[4]), q5.push_back((float)k.q[5]);
        } else if (k.kids == 0) {
          for (int j = k.first; j < k.first + k.count; j++) {
            gx.push_back((float)(p.x[j] - ox)), gy.push_back((float)(p.y[j] - oy));
            gz.push_back((float)(p.z[j] - oz)), gm.push_back((float)p.m[j]);
          }
        } else {
          for (int j = 0; j < k.kids; j++) stack[top++] = k.child[j];
        }
      }
      const float e2 = (float)(S.eps * S.eps);
      for (int i = g.first; i < g.first + g.count; i++) {
        const float x = (float)(p.x[i] - ox), y = (float)(p.y[i] - oy), z = (float)(p.z[i] - oz);
        const float vx = (float)p.px[i], vy = (float)p.py[i], vz = (float)p.pz[i];
        const float h = (float)p.h[i], hi = 1 / h, rho = (float)p.rho[i], ci = (float)p.c[i];
        const float pri = (float)(p.P[i] / (p.omega[i] * p.rho[i] * p.rho[i]));
        const float bi = (float)p.bal[i], hi5 = KW * hi * hi * hi * hi * hi;
        const float al = (float)S.alpha, be = (float)S.beta;
        float ax = 0, ay = 0, az = 0, pdv = 0, visc = 0, muMax = 0;
        const float *X = s.x.data(), *Y = s.y.data(), *Z = s.z.data(), *M = s.m.data();
        const float *VX = s.vx.data(), *VY = s.vy.data(), *VZ = s.vz.data();
        const float *H1 = s.h1.data(), *HH = s.h.data(), *PR = s.pr.data(), *RH = s.rhoi.data();
        const float *C = s.c.data(), *BA = s.bal.data();
#pragma clang loop vectorize(enable) interleave(enable)
        for (int k = 0; k < n; k++) {
          const float dx = x - X[k], dy = y - Y[k], dz = z - Z[k];
          const float r2 = dx * dx + dy * dy + dz * dz, r = std::sqrt(r2);
          const float ei = std::max(0.0f, 1.0f - 0.5f * r * hi);
          const float ej = std::max(0.0f, 1.0f - 0.5f * r * H1[k]);
          const float h1 = H1[k], hj5 = KW * h1 * h1 * h1 * h1 * h1;
          const float fi = -5.0f * ei * ei * ei * hi5;  // times the vector r
          const float fj = -5.0f * ej * ej * ej * hj5;
          const float ux = vx - VX[k], uy = vy - VY[k], uz = vz - VZ[k];
          const float vr = ux * dx + uy * dy + uz * dz;
          const float hb = 0.5f * (h + HH[k]);
          const float mu = std::min(0.0f, vr) * hb / (r2 + 0.01f * hb * hb);
          const float pi = (-al * 0.5f * (ci + C[k]) * mu + be * mu * mu) /
                           (0.5f * (rho + RH[k])) * 0.5f * (bi + BA[k]);
          const float fb = 0.5f * (fi + fj);
          const float f = -M[k] * (pri * fi + PR[k] * fj + pi * fb);
          ax += f * dx, ay += f * dy, az += f * dz;
          pdv += M[k] * vr * fi;
          visc += M[k] * vr * pi * fb;
          const float near = (ei + ej) > 0 ? -mu : 0.0f;
          muMax = std::max(muMax, near);
        }
        float px = 0, py = 0, pz = 0, phi = 0;
        {
          const int k1 = (int)gx.size();
          const float *GX = gx.data(), *GY = gy.data(), *GZ = gz.data(), *GM = gm.data();
#pragma clang loop vectorize(enable) interleave(enable)
          for (int k = 0; k < k1; k++) {
            const float dx = GX[k] - x, dy = GY[k] - y, dz = GZ[k] - z;
            const float w = 1 / std::sqrt(dx * dx + dy * dy + dz * dz + e2);
            const float f = GM[k] * w * w * w;
            px += f * dx, py += f * dy, pz += f * dz, phi -= GM[k] * w;
          }
          const int k2 = (int)nx.size();
          const float *NX = nx.data(), *NY = ny.data(), *NZ = nz.data(), *NM = nm.data();
          const float *Q0 = q0.data(), *Q1 = q1.data(), *Q2 = q2.data(), *Q3 = q3.data(),
                      *Q4 = q4.data(), *Q5 = q5.data();
#pragma clang loop vectorize(enable) interleave(enable)
          for (int k = 0; k < k2; k++) {
            const float dx = x - NX[k], dy = y - NY[k], dz = z - NZ[k];
            const float w = 1 / std::sqrt(dx * dx + dy * dy + dz * dz + e2), w2 = w * w;
            const float w3 = w * w2, w5 = w3 * w2;
            const float a0 = Q0[k] * dx + Q3[k] * dy + Q4[k] * dz;
            const float a1 = Q3[k] * dx + Q1[k] * dy + Q5[k] * dz;
            const float a2 = Q4[k] * dx + Q5[k] * dy + Q2[k] * dz;
            const float rqr = a0 * dx + a1 * dy + a2 * dz;
            const float f = -NM[k] * w3 - 2.5f * rqr * w5 * w2;
            px += f * dx + a0 * w5, py += f * dy + a1 * w5, pz += f * dz + a2 * w5;
            phi -= NM[k] * w + 0.5f * rqr * w5;
          }
        }
        p.phi[i] = phi + p.m[i] / S.eps;
        p.ax[i] = ax + px, p.ay[i] = ay + py, p.az[i] = az + pz;
        p.du[i] = pri * pdv + (S.viscousHeat ? 0.5 * visc : 0.0);
        const double sig = p.c[i] * (1 + 1.2 * S.alpha * 0.5) + 1.2 * S.beta * 0.5 * muMax;
        dtMin = std::min(dtMin, S.courant * p.h[i] / sig);
        const double acc = std::sqrt(p.ax[i] * p.ax[i] + p.ay[i] * p.ay[i] + p.az[i] * p.az[i]);
        dtMin = std::min(dtMin, 0.25 * std::sqrt(p.h[i] / (acc + 1e-12)));
      }
    }
    std::lock_guard<std::mutex> lock(m);
    dtAll = std::min(dtAll, dtMin);
  });
  return dtAll;
}

static const double U_MIN = 1e5 / U_U;

struct Sim {
  Particles p;
  Tree tree;
  double time = 0, dt = 0;
  void evaluate() {
    tree.build(p);
    density(p, tree);
    tree.refreshH(p);
    dt = forces(p, tree);
  }
  void start() {
    p.px = p.vx, p.py = p.vy, p.pz = p.vz, p.pu = p.u;
    evaluate();
  }
  // One kick-drift-kick; `damp` holds velocities back towards rotation at `spin`.
  void step(double limit, double damp = 0, double spin = 0) {
    const double d = std::min(dt, limit), half = d / 2;
    for (int i = 0; i < p.n; i++) {
      p.vx[i] += p.ax[i] * half, p.vy[i] += p.ay[i] * half, p.vz[i] += p.az[i] * half;
      p.u[i] = std::max(U_MIN, p.u[i] + p.du[i] * half);
      p.x[i] += p.vx[i] * d, p.y[i] += p.vy[i] * d, p.z[i] += p.vz[i] * d;
      p.px[i] = p.vx[i] + p.ax[i] * half, p.py[i] = p.vy[i] + p.ay[i] * half;
      p.pz[i] = p.vz[i] + p.az[i] * half;
      p.pu[i] = std::max(U_MIN, p.u[i] + p.du[i] * half);
    }
    evaluate();
    for (int i = 0; i < p.n; i++) {
      p.vx[i] += p.ax[i] * half, p.vy[i] += p.ay[i] * half, p.vz[i] += p.az[i] * half;
      p.u[i] = std::max(U_MIN, p.u[i] + p.du[i] * half);
      if (damp > 0) {
        const double k = std::exp(-damp * d), rx = -spin * p.y[i], ry = spin * p.x[i];
        p.vx[i] = rx + (p.vx[i] - rx) * k, p.vy[i] = ry + (p.vy[i] - ry) * k, p.vz[i] *= k;
      }
    }
    time += d;
  }
  void sums(double out[8]) const {
    double kin = 0, in = 0, pot = 0, L = 0, px = 0, py = 0, pz = 0, M = 0;
    for (int i = 0; i < p.n; i++) {
      const double m = p.m[i];
      M += m;
      kin += 0.5 * m * (p.vx[i] * p.vx[i] + p.vy[i] * p.vy[i] + p.vz[i] * p.vz[i]);
      in += m * p.u[i];
      pot += 0.5 * m * p.phi[i];
      L += m * (p.x[i] * p.vy[i] - p.y[i] * p.vx[i]);
      px += m * p.vx[i], py += m * p.vy[i], pz += m * p.vz[i];
    }
    out[0] = kin, out[1] = in, out[2] = pot, out[3] = kin + in + pot, out[4] = L;
    out[5] = std::sqrt(px * px + py * py + pz * pz), out[6] = M;
  }
};

// ---- a hydrostatic, isentropic body of core and mantle ----
struct Profile {
  vector<double> r, m, rho, u;
  vector<int> mat;
  double radius = 0;
};

static double coldAt(int k, double rho) { return cold.at(k, rho); }

// The density where `mat` at temperature `T` has pressure `P`.
static double densityAt(int k, double P, double T) {
  double lo = 0.6 * MAT[k].rho0, hi = 6 * MAT[k].rho0;
  for (int it = 0; it < 80; it++) {
    const double mid = 0.5 * (lo + hi);
    double p, c2;
    eos(k, mid, coldAt(k, mid) + MAT[k].cv * T, p, c2);
    (p < P || p == 0 ? lo : hi) = mid;
  }
  return 0.5 * (lo + hi);
}

static bool shoot(double M, double R, double core, double T, Profile* out) {
  const int n = 4000;
  const double dr = R / n;
  double m = M, r = R, T0 = T;
  int k = 0;
  double rho = densityAt(0, 1e-7, T0), u = coldAt(0, rho) + MAT[0].cv * T0;
  if (out) *out = Profile(), out->radius = R;
  for (int i = 0; i < n; i++) {
    if (k == 0 && m <= core * M) {
      double P, c2;
      eos(0, rho, u, P, c2);
      const double t = (u - coldAt(0, rho)) / MAT[0].cv;
      k = 1;
      rho = densityAt(1, P, t);
      u = coldAt(1, rho) + MAT[1].cv * t;
    }
    if (out) out->r.push_back(r), out->m.push_back(m), out->rho.push_back(rho), out->u.push_back(u),
        out->mat.push_back(k);
    double P, c2;
    eos(k, rho, u, P, c2);
    const double g = m / (r * r);
    const double drho = rho * g / c2 * dr;
    m -= 4 * M_PI * r * r * rho * dr;
    if (m <= 0) return r > 2 * dr;  // ran out of mass before the centre: too big a radius
    u += P / (rho * rho) * drho;
    rho += drho;
    r -= dr;
    if (r < dr) break;
  }
  return false;
}

static Profile body(double M, double core, double T) {
  double lo = 0.4 * std::cbrt(M), hi = 2.0 * std::cbrt(M);
  for (int it = 0; it < 60; it++) {
    const double mid = 0.5 * (lo + hi);
    (shoot(M, mid, core, T, nullptr) ? hi : lo) = mid;
  }
  Profile out;
  shoot(M, 0.5 * (lo + hi), core, T, &out);
  std::reverse(out.r.begin(), out.r.end()), std::reverse(out.m.begin(), out.m.end());
  std::reverse(out.rho.begin(), out.rho.end()), std::reverse(out.u.begin(), out.u.end());
  std::reverse(out.mat.begin(), out.mat.end());
  const double off = out.m.front();
  for (double& m : out.m) m = (m - off) / (M - off) * M;
  return out;
}

// Equal-mass particles on spherical shells, spread by the golden spiral, each shell turned at random.
static Particles fill(const Profile& f, double mp, int which, std::mt19937& rng) {
  Particles p;
  vector<double> x, y, z, u, rho;
  vector<int> mat;
  std::uniform_real_distribution<double> U(0, 1);
  const double M = f.m.back();
  auto at = [&](double m) {
    const int i = (int)(std::upper_bound(f.m.begin(), f.m.end(), m) - f.m.begin());
    return std::min((int)f.m.size() - 1, std::max(1, i));
  };
  double coreMass = 0;
  for (size_t i = 0; i < f.m.size(); i++)
    if (f.mat[i] == 1) coreMass = f.m[i];
  double done = 0;
  while (done < M - 0.5 * mp) {
    const double end = done < coreMass - 0.5 * mp ? coreMass : M;
    const int i = at(done + 0.5 * mp);
    const double r = f.r[i], d = std::cbrt(mp / f.rho[i]);
    const double outer = r + d;
    double mass = 4.0 / 3 * M_PI * (std::pow(outer, 3) - std::pow(done > 0 ? r : 0, 3)) * f.rho[i];
    int count = std::max(1, (int)std::lround(mass / mp));
    const int left = std::max(1, (int)std::lround((end - done) / mp));
    if (count > left || left - count < 0.4 * count) count = left;
    const int j = at(done + 0.5 * count * mp);
    const double rs = done == 0 && count == 1 ? 0 : f.r[j];
    // A random turn.
    const double a = 2 * M_PI * U(rng), cb = 2 * U(rng) - 1, sb = std::sqrt(1 - cb * cb),
                 c = 2 * M_PI * U(rng);
    for (int k = 0; k < count; k++) {
      const double cz = 1 - (2 * k + 1.0) / count, sz = std::sqrt(std::max(0.0, 1 - cz * cz));
      const double t = M_PI * (1 + std::sqrt(5.0)) * k + a;
      const double X = sz * std::cos(t), Y = sz * std::sin(t);
      const double Y2 = Y * cb - cz * sb, Z2 = Y * sb + cz * cb;
      x.push_back(rs * (X * std::cos(c) - Y2 * std::sin(c)));
      y.push_back(rs * (X * std::sin(c) + Y2 * std::cos(c)));
      z.push_back(rs * Z2);
      u.push_back(f.u[j]), rho.push_back(f.rho[j]), mat.push_back(f.mat[j]);
    }
    done += count * mp;
  }
  p.resize((int)x.size());
  for (int i = 0; i < p.n; i++) {
    p.x[i] = x[i], p.y[i] = y[i], p.z[i] = z[i], p.u[i] = u[i], p.mat[i] = mat[i];
    p.m[i] = mp, p.body[i] = which, p.id[i] = i, p.h[i] = S.eta * std::cbrt(mp / rho[i]);
  }
  return p;
}

static void settle(Particles& p, double seconds, double spinTo, const char* name) {
  Sim s;
  s.p = p;
  S.viscousHeat = false;
  s.start();
  const double end = seconds / T_U;
  while (s.time < end) {
    const double f = s.time / end;
    const double spin = spinTo * std::min(1.0, f / 0.5);
    s.step(end - s.time + 1e-9, f < 0.8 ? 3.0 : 0.6, spin);
  }
  S.viscousHeat = true;
  // Out of its own drift, turning as asked.
  double c[3] = {0, 0, 0}, M = 0, rms = 0, far = 0;
  for (int i = 0; i < s.p.n; i++) {
    c[0] += s.p.m[i] * s.p.x[i], c[1] += s.p.m[i] * s.p.y[i], c[2] += s.p.m[i] * s.p.z[i];
    M += s.p.m[i];
  }
  vector<double> rr;
  for (int i = 0; i < s.p.n; i++) {
    s.p.x[i] -= c[0] / M, s.p.y[i] -= c[1] / M, s.p.z[i] -= c[2] / M;
    const double rx = -spinTo * s.p.y[i], ry = spinTo * s.p.x[i];
    rms += std::pow(s.p.vx[i] - rx, 2) + std::pow(s.p.vy[i] - ry, 2) + std::pow(s.p.vz[i], 2);
    s.p.vx[i] = rx, s.p.vy[i] = ry, s.p.vz[i] = 0;
    rr.push_back(std::sqrt(s.p.x[i] * s.p.x[i] + s.p.y[i] * s.p.y[i] + s.p.z[i] * s.p.z[i]));
  }
  std::sort(rr.begin(), rr.end());
  far = rr[(size_t)(0.995 * rr.size())];
  double rhoMax = 0;
  for (double r : s.p.rho) rhoMax = std::max(rhoMax, r);
  printf("settled %s: n=%d radius(99.5%%)=%.4f leftover speed=%.1f m/s central density=%.0f kg/m3\n",
         name, s.p.n, far, std::sqrt(rms / s.p.n) * V_U, rhoMax * D_U);
  fflush(stdout);
  p = s.p;
}

static void snapshot(const Sim& s, const std::string& dir, int index, double sinceContact) {
  const Particles& p = s.p;
  char name[64];
  snprintf(name, sizeof name, "/snap_%04d.bin", index);
  std::ofstream f(dir + name, std::ios::binary);
  const double head[2] = {sinceContact, (double)p.n};
  f.write((const char*)head, sizeof head);
  vector<float> row((size_t)p.n * 9);
  // In the order of the particles' numbers, so a row is the same particle in every file.
  for (int i = 0; i < p.n; i++) {
    float* r = &row[(size_t)p.id[i] * 9];
    r[0] = (float)p.x[i], r[1] = (float)p.y[i], r[2] = (float)p.z[i];
    r[3] = (float)p.vx[i], r[4] = (float)p.vy[i], r[5] = (float)p.vz[i];
    r[6] = (float)p.u[i], r[7] = (float)p.rho[i], r[8] = (float)p.phi[i];
  }
  f.write((const char*)row.data(), (std::streamsize)(row.size() * sizeof(float)));
}

int main(int argc, char** argv) {
  std::map<std::string, double> o = {
      {"n", 50000},   {"mt", 0.887},  {"mi", 0.133}, {"v", 1.0},     {"angle", 45},
      {"core", 0.3},  {"T", 2000},    {"before", 2}, {"after", 30},  {"spin", 0},
      {"settle", 10000}, {"threads", 10}, {"seed", 1}, {"theta", 0.6}, {"courant", 0.25},
      {"alpha", 1.5}, {"eps", 0},     {"hmax", 0.25}, {"every", 300}, {"resume", -1}};
  if (argc < 2) return 1;
  const std::string dir = argv[1];
  for (int i = 2; i < argc; i++) {
    const std::string a = argv[i];
    const size_t e = a.find('=');
    if (e == std::string::npos || !o.count(a.substr(0, e))) {
      fprintf(stderr, "unknown setting %s\n", a.c_str());
      return 1;
    }
    o[a.substr(0, e)] = atof(a.c_str() + e + 1);
  }
  pool = new Pool((int)o["threads"]);
  const double Mt = o["mt"], Mi = o["mi"], M = Mt + Mi, mp = M / o["n"];
  S.theta = o["theta"], S.courant = o["courant"], S.alpha = o["alpha"], S.beta = 2 * o["alpha"];
  S.hmax = o["hmax"];
  S.eps = o["eps"] > 0 ? o["eps"] : 0.6 * std::cbrt(4.0 / 3 * M_PI / o["n"]);
  std::mt19937 rng((unsigned)o["seed"]);
  const Profile ft = body(Mt, o["core"], o["T"]), fi = body(Mi, o["core"], o["T"]);
  printf("target R=%.4f centre %.0f kg/m3; impactor R=%.4f centre %.0f kg/m3\n", ft.radius,
         ft.rho.front() * D_U, fi.radius, fi.rho.front() * D_U);
  Particles t = fill(ft, mp, 0, rng), q = fill(fi, mp, 1, rng);
  // Spin of the target, hours (negative: against the impact).
  const double spin = o["spin"] == 0 ? 0 : 2 * M_PI / (o["spin"] * 3600 / T_U);
  const int resume = (int)o["resume"];
  if (resume < 0) {
    settle(t, o["settle"], spin, "target");
    settle(q, o["settle"], 0, "impactor");
  }

  // Contact: centres a radius sum apart, moving at `v` escape speeds, `angle` off the line of
  // centres. Then back along the two-body path for `before` hours.
  const double Rt = ft.radius, Ri = fi.radius, span = Rt + Ri;
  const double vesc = std::sqrt(2 * M / span), vc = o["v"] * vesc, an = o["angle"] * M_PI / 180;
  double rx = span * std::sin(an), ry = -span * std::cos(an), vx = 0, vy = vc;
  // The impactor below (−y), moving up, passing on the +x side: angular momentum along +z.
  const double L = Mt * Mi / M * (rx * vy - ry * vx);
  printf("mutual escape speed %.2f km/s, contact %.2f km/s, L=%.3e kg m2/s (%.2f of today's 3.5e34)\n",
         vesc * V_U / 1e3, vc * V_U / 1e3, L * M_EARTH * R_EARTH * V_U, L * M_EARTH * R_EARTH * V_U / 3.5e34);
  {
    double back = o["before"] * 3600 / T_U;
    const double d = 1e-4;
    for (double s = 0; s < back; s += d) {
      auto acc = [&](double x, double y, double& ax, double& ay) {
        const double r = std::sqrt(x * x + y * y), g = -M / (r * r * r);
        ax = g * x, ay = g * y;
      };
      double ax, ay;
      acc(rx, ry, ax, ay);
      vx -= ax * d / 2, vy -= ay * d / 2;
      rx -= vx * d, ry -= vy * d;
      acc(rx, ry, ax, ay);
      vx -= ax * d / 2, vy -= ay * d / 2;
    }
  }
  Sim s;
  s.p.resize(t.n + q.n);
  for (int i = 0; i < s.p.n; i++) {
    const bool first = i < t.n;
    const Particles& f = first ? t : q;
    const int j = first ? i : i - t.n;
    const double w = first ? -Mi / M : Mt / M;
    s.p.x[i] = f.x[j] + w * rx, s.p.y[i] = f.y[j] + w * ry, s.p.z[i] = f.z[j];
    s.p.vx[i] = f.vx[j] + w * vx, s.p.vy[i] = f.vy[j] + w * vy, s.p.vz[i] = f.vz[j];
    s.p.u[i] = f.u[j], s.p.m[i] = f.m[j], s.p.h[i] = f.h[j], s.p.mat[i] = f.mat[j];
    s.p.body[i] = first ? 0 : 1, s.p.id[i] = i;
  }
  if (resume >= 0) {
    // Carry on from a snapshot: its particles are in id order, as `fill` made them.
    char name[32];
    snprintf(name, sizeof name, "/snap_%04d.bin", resume);
    std::ifstream f(dir + name, std::ios::binary);
    double head[2];
    f.read((char*)head, 16);
    if (!f || (int)head[1] != s.p.n) return 3;
    vector<float> row(9 * (size_t)s.p.n);
    f.read((char*)row.data(), (std::streamsize)(row.size() * 4));
    // Settling had reordered them, so which is rock and which iron is as the first run wrote it.
    vector<uint8_t> kind(s.p.n);
    std::ifstream g(dir + "/kinds.bin", std::ios::binary);
    g.read((char*)kind.data(), (std::streamsize)kind.size());
    if (!f || !g) return 3;
    for (int i = 0; i < s.p.n; i++) {
      s.p.mat[i] = kind[i] & 1, s.p.body[i] = kind[i] >> 1;
      const float* r = &row[9 * (size_t)i];
      s.p.x[i] = r[0], s.p.y[i] = r[1], s.p.z[i] = r[2];
      s.p.vx[i] = r[3], s.p.vy[i] = r[4], s.p.vz[i] = r[5], s.p.u[i] = r[6];
      s.p.h[i] = std::min((double)S.hmax, 1.2 * std::cbrt(s.p.m[i] / r[7]));
    }
    s.time = (head[0] + o["before"] * 3600) / T_U;
    printf("resumed at %.2f h\n", head[0] / 3600);
  } else {
    std::ofstream f(dir + "/kinds.bin", std::ios::binary);
    vector<uint8_t> kind(s.p.n);
    for (int i = 0; i < s.p.n; i++) kind[i] = (uint8_t)(s.p.mat[i] + 2 * s.p.body[i]);
    f.write((const char*)kind.data(), (std::streamsize)kind.size());
  }
  s.start();
  const double begin = -o["before"] * 3600, end = o["after"] * 3600;
  double sums[8];
  s.sums(sums);
  const double E0 = sums[3], L0 = sums[4];
  printf("start n=%d E=%.6f L=%.6f\n", s.p.n, E0, L0);
  std::ofstream log(dir + "/log.csv", resume < 0 ? std::ios::out : std::ios::app);
  if (resume < 0) log << "seconds,steps,kinetic,internal,potential,energy_error,L_error,momentum,dt\n";
  int index = resume < 0 ? 0 : resume + 1, steps = 0;
  if (resume < 0) snapshot(s, dir, index++, begin);
  const auto wall = std::chrono::steady_clock::now();
  double due = resume < 0 ? begin + (o["every"] > 240 ? 240 : o["every"]) : begin + s.time * T_U + o["every"];
  for (;;) {
    const double now = begin + s.time * T_U;
    if (now >= end - 1e-6) break;
    s.step((due - now) / T_U);
    steps++;
    const double at = begin + s.time * T_U;
    if (at >= due - 1e-3) {
      snapshot(s, dir, index++, at);
      s.sums(sums);
      const double took =
          std::chrono::duration<double>(std::chrono::steady_clock::now() - wall).count();
      log << at << ',' << steps << ',' << sums[0] << ',' << sums[1] << ',' << sums[2] << ','
          << (sums[3] - E0) / std::fabs(E0) << ',' << (sums[4] - L0) / L0 << ',' << sums[5] << ','
          << s.dt * T_U << '\n';
      log.flush();
      printf("t=%7.2f h steps=%6d dt=%5.2f s dE=%+.4f dL=%+.4f wall=%.0f s\n", at / 3600, steps,
             s.dt * T_U, (sums[3] - E0) / std::fabs(E0), (sums[4] - L0) / L0, took);
      fflush(stdout);
      // Close together while it is violent, further apart once it is orbits.
      due = at + (at < 3 * 3600 ? std::min(120.0, o["every"]) : o["every"]);
      if (!(std::fabs(sums[3] - E0) < 0.5 * std::fabs(E0))) return 2;
    }
  }
  return 0;
}
