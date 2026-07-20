# Changelog

## 2.4.0 (2026-07-20)

### ⚠️ Breaking Language Corrections

This release aligns the extension with the official IBM 4680/4690 BASIC Language Reference V1R2. Syntax elements that were incorrect or from other BASIC dialects have been fixed.

#### Syntax Highlighting
- **FIX**: Hex constants now use suffix `H` (e.g., `0FFH`) instead of prefix `&H`. Binary constants now use suffix `B` (e.g., `01011B`).
- **FIX**: Exponential/scientific notation (`5.82E2`, `-.229E-3`) now correctly highlighted as numeric constants.
- **FIX**: Removed non-existent preprocessor directives (`%If`, `%Else`, `%Endif`, `%defined`). Only valid 4690 BASIC directives remain: `%ENVIRON`, `%INCLUDE`, `%DEBUG`, `%NOLIST`, `%LIST`, `%EJECT`, `%PAGE`.
- **FIX**: `#` (I/O session) now only highlighted when followed by a digit (`#1`, `#99`), not in every context.
- **FIX**: String functions (`CHR$`, `LEFT$`, `RIGHT$`, etc.) no longer incorrectly scoped as `keyword.other.statement`; now use `support.function.string`.
- **FIX**: Added missing logical operators `IMP` and `EQV`.
- **FIX**: Added missing I/O keywords: `QUIESCE`, `RETRY`, `FORM`, `HOLD`, `SERIAL`, `LINK`, `BUFFSIZE`.
- **FIX**: `CONSOLE` removed from statement keywords (it is a device name, not an executable statement).
- **FIX**: `EXTERNAL` now recognized as a valid modifier in SUB/FUNCTION/DEF declarations.

#### Autocomplete
- **REMOVED**: Non-existent built-in functions: `now`, `today`, `timedate`, `msgbox`, `beep`, `cls`.
- **ADDED**: 22 missing built-in functions: `STRING$`, `TRANSLATE$`, `PACK$`, `UNPACK$`, `SADD`, `INT`, `ATN`, `RND`, `ROUND`, `FLOAT`, `PEEK`, `VARPTR`, `FRE`, `MFRE`, `SIZE`, `PTRRTN`, `SHIFT`, `CONCHAR%`, `CONSTAT%`, `EVENT%`, `GET`, `GETLONG`, `INKEY`, `TAB`, `COMMAND$`, `ERR`, `ERRF%`.
- **REMOVED**: Non-existent keyword `EXIT DEF` (DEF FN is single-line only).
- **REMOVED**: `END IF` (with space) — only `ENDIF` is valid.
- **ADDED**: Keywords: `DEF FN`, `IMP`, `EQV`, `COMMON`, `CHAIN`, `ON ASYNC ERROR CALL`, `RESUME RETRY`.

#### Language Configuration
- **FIX**: `wordPattern` now includes `%` so integer variables (`I%`, `counter%`) are selected completely on double-click.
- **FIX**: Code folding markers no longer treat standalone `BEGIN`/`END` as foldable blocks (BEGIN only exists within `IF/THEN BEGIN...ENDIF`).

#### Snippets
- **FIX**: "Variable Real" no longer includes incorrect `%` suffix (REAL variables have no suffix).
- **FIX**: "Match Function" now has correct parameter order: `MATCH(source$, pattern$)`.
- **REMOVED**: Invalid "Begin Block" snippet (standalone `BEGIN/END` does not exist in 4690 BASIC).
- **FIX**: "Function" snippet defaults to `PUBLIC` instead of `EXTERNAL`.
- **FIX**: Variable type snippets use uppercase `INTEGER*2` / `INTEGER*4`.
- **ADDED**: 7 new file operation snippets: Open File, Create File, Close File, Write File, Read File, Read Line, If End File.

## 2.3.0

- Initial public release (pre-correction baseline).
