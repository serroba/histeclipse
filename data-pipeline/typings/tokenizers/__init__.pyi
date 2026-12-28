# The parts of tokenizers the passage vectors use.

class Encoding:
    @property
    def ids(self) -> list[int]: ...

class Truncation:
    def __init__(self, *, max_length: int) -> None: ...

class CompiledTokenizer:
    def encode(self, sequence: str) -> Encoding: ...

class Tokenizer:
    truncation: Truncation | None
    @staticmethod
    def from_file(path: str) -> Tokenizer: ...
    def compile(self) -> CompiledTokenizer: ...
