// Collection locations and determinations follow the individual Olduvai catalogue records.
// OH 5 has its own illustrated entry in fossilGallery.
const specimens: [number, string, string][] = [
  [65, 'Homo habilis', 'Upper jaw with teeth and part of the lower face.'],
  [
    7,
    'Homo habilis',
    'The type specimen includes a lower jaw and skull fragments. Hand bones were found with it.',
  ],
  [9, 'Homo erectus', 'The thick skullcap nicknamed Chellean Man.'],
  [24, 'Homo habilis', 'The crushed skull nicknamed Twiggy.'],
  [62, 'Homo habilis', 'Fragments of the skull and limbs.'],
  [8, 'Hominin', 'A partial foot whose species assignment is debated.'],
  [3, 'Australopithecus', 'Milk canine and molars.'],
  [4, 'Homo habilis', 'Teeth and part of a lower jaw.'],
  [6, 'Homo habilis', 'Skull and leg fragments.'],
  [10, 'Hominin', 'A right phalanx.'],
  [11, 'Homo', 'Part of an upper jaw, palate and tooth.'],
  [12, 'Homo erectus', 'Bones of the skull.'],
  [13, 'Homo habilis', 'Skull and parts of both jaws.'],
  [14, 'Hominin', 'Skull fragments.'],
  [15, 'Homo', 'A canine and a molar.'],
  [16, 'Homo habilis', 'Skull, tooth and jaw material.'],
  [20, 'Hominin', 'A left thigh bone fragment, possibly Paranthropus boisei.'],
  [22, 'Homo', 'Part of a right jaw, possibly Homo erectus.'],
  [23, 'Homo erectus', 'Part of the left lower jaw.'],
  [28, 'Homo erectus', 'Pelvis and thigh bone fragments.'],
  [34, 'Homo', 'Thigh and shin bones.'],
  [35, 'Homo habilis', 'The two bones of the lower leg, the tibia and fibula.'],
  [37, 'Homo habilis', 'Jaw and molars.'],
  [40, 'Homo', 'A milk molar.'],
  [48, 'Homo habilis', 'A collarbone.'],
  [60, 'Paranthropus boisei', 'A molar.'],
  [80, 'Paranthropus boisei', 'Teeth and arm bones.'],
];
export const olduvai: [string, string, string, string, string][] = specimens.map(
  ([number, name, note]) => [
    number === 65 ? 'NNHMA' : 'NMT',
    name === 'Hominin' ? '' : (name.split(' ')[0] ?? ''),
    `OH ${String(number)} · ${name}`,
    `Olduvai Gorge, Tanzania · ${note}`,
    `https://olduvai-paleo.org/specimen/oh-${String(number)}/`,
  ],
);
