# Stubs for exactly the parts of astropy's FITS reader the pipeline uses (#1951).
from types import TracebackType
from typing import Self

class _Columns:
    names: list[str]

class _Table:
    columns: _Columns

class HDUList:
    def __getitem__(self, index: int) -> _Table: ...
    def __enter__(self) -> Self: ...
    def __exit__(
        self,
        kind: type[BaseException] | None,
        error: BaseException | None,
        trace: TracebackType | None,
    ) -> None: ...

def open(name: object, *, memmap: bool = ...) -> HDUList: ...  # noqa: A001
