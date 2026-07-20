# Synthesis BASIC — VS Code Language Support

Syntax highlighting, autocomplete, code navigation, and snippets for **IBM 4680/4690 Synthesis BASIC** — the proprietary BASIC dialect used in point-of-sale (POS) terminal and controller applications on the IBM 4680/4690 Store System.

## Features

| Feature | Description |
|---|---|
| **Syntax highlighting** | Full TextMate grammar: comments (`!`, `REM`), preprocessor (`%`), hex/binary/exponential numbers, types, keywords, built-in functions, I/O sessions, operators |
| **Autocomplete** | 50+ keywords, 56 built-in functions, workspace symbols, locals, and labels (context-aware after `GOTO`/`GOSUB`/`RESUME`) |
| **Go to Definition** | `F12` — resolves locals, labels, public/private symbols, name variants (`?` prefix, `$` suffix), and module-qualified names |
| **Find All References** | `Shift+F12` — indexed symbol entries + regex textual search |
| **Hover** | Type, parameters, scope, containing block, and file location shown on mouse hover |
| **Signature Help** | Parameter hints on `(` and `,` for SUB, FUNCTION, and DEF calls |
| **Document Symbols** | `Ctrl+Shift+O` — hierarchical outline of SUBs, FUNCTIONs, DEFs, labels, and globals |
| **Workspace Symbols** | `Ctrl+T` — fuzzy search across all `.bas`/`.j86` files |
| **Code Folding** | Fold SUB/FUNCTION/DEF/IF-WHILE-FOR blocks |
| **Code Snippets** | 55+ snippets: subroutines, functions, flow control, I/O, logging, string helpers |

## Language Reference

### IBM 4680/4690 BASIC at a Glance

IBM 4680 BASIC is a compiled, high-level language based on CB86 from Digital Research. It is used to build transactional applications and user exits for the IBM 4680/4690 Store System operating system.

| Concept | Detail |
|---|---|
| **File extensions** | `.bas`, `.j86` |
| **Compilation** | `BASIC.EXE` → `.OBJ` → `LINK86` + Runtime → `.286` → `POSTLINK` |
| **Memory models** | Large (Controller), Medium (Terminal), Big (Terminal v3) |
| **Runtime libraries** | `SB286L.L86` (Large), `SB286M.L86` (Medium), `SB286LT.L86` (Big) |

### Data Types

| Type | Declaration | Suffix | Range |
|---|---|---|---|
| **Integer*1** | `INTEGER*1` | `%` | -128 to +127 |
| **Integer*2** | `INTEGER*2` | `%` | -32,768 to +32,767 |
| **Integer*4** | `INTEGER*4` | `%` | -2,147,483,648 to +2,147,483,647 |
| **Real** | `REAL` | _(none)_ | 1.0E-64 to 9.99E62 (18 digits) |
| **String** | `STRING` | `$` | Up to 65,520 characters |

### Constants

```basic
0FFH              ! Hexadecimal (numeric prefix + suffix H)
01011B            ! Binary (suffix B)
5.82E2            ! Exponential (scientific notation)
"text"            ! String literal ("" for embedded quotes)
```

### Statements (partial list)

```basic
! — I/O
CREATE "file" AS 1            OPEN "file" AS 2
WRITE #1; data$               READ #2; var$
CLOSE 1                       IF END #1 THEN label
DELETE "file"

! — Control flow
IF cond THEN stmt ELSE stmt   IF cond THEN BEGIN ... ENDIF
FOR i = 1 TO 10 STEP 2        NEXT i
WHILE cond ... WEND           ON expr GOTO label1, label2

! — Modularity
SUB name(params)               END SUB
FUNCTION name(params)          FEND
DEF FNname(p) = expr           CALL name(args)

! — Error handling
ON ERROR GOTO label            RESUME / RESUME label / RESUME RETRY
ON ASYNC ERROR CALL handler
ERR / ERRF% / ERRL / ERRN
```

### Built-in Functions (56 total)

| Category | Functions |
|---|---|
| **String** | `STR$`, `VAL`, `LEN`, `UCASE$`, `LCASE$`, `CHR$`, `ASC`, `LEFT$`, `RIGHT$`, `MID$`, `TRIM$`, `LTRIM$`, `RTRIM$`, `STRING$`, `TRANSLATE$`, `PACK$`, `UNPACK$`, `MATCH`, `POS`, `SADD` |
| **Numeric** | `INT`, `INT%`, `ABS`, `SQR`, `SGN`, `SIN`, `COS`, `TAN`, `ATN`, `LOG`, `EXP`, `RND`, `ROUND`, `FLOAT`, `MOD`, `SHIFT` |
| **Memory** | `PEEK`, `VARPTR`, `FRE`, `MFRE`, `SIZE`, `PTRRTN` |
| **I/O** | `CONCHAR%`, `CONSTAT%`, `EVENT%`, `GET`, `GETLONG`, `INKEY`, `TAB` |
| **System** | `DATE$`, `TIME$`, `COMMAND$`, `ERR`, `ERRF%`, `ERRL`, `ERRN` |

### Identifier Rules

- Up to **50 significant characters**
- First character: letter or `?`
- Allowed characters: letters, digits, period (`.`)
- Suffixes (`$`, `%`) only as **last character**
- Labels use `:` suffix and only **31 significant characters**
- Case-insensitive (except inside string data)

### Preprocessor Directives

```basic
%ENVIRON C                    ! Controller (Large Memory Model)
%ENVIRON T                    ! Terminal (Medium Memory Model)
%INCLUDE "file.j86"           ! Include external source
%DEBUG                        ! Enable debug info (v3)
%NOLIST / %LIST               ! Suppress/resume listing
%EJECT / %PAGE                ! Listing pagination
```

## Usage

1. Open any `.bas` or `.j86` file in VS Code
2. The language activates automatically
3. First open triggers workspace indexing — wait for "Indexing Synthesis Basic symbols..." to complete for full IntelliSense

### Commands (`Ctrl+Shift+P`)

| Command | Description |
|---|---|
| `Synthesis BASIC: Re-index workspace symbols` | Force re-index all `.bas`/`.j86` files |
| `Synthesis BASIC: Go to Definition` | Navigate to symbol definition |
| `Synthesis BASIC: Find All References` | Find all usages of symbol |

## Installation

### From VSIX

```bash
code --install-extension synthesis-basic-2.4.0.vsix
```

### From Source

```bash
git clone https://github.com/napse/vscode-synthesis-basic.git
cd vscode-synthesis-basic
# Copy to VS Code extensions folder:
#   Windows: %USERPROFILE%\.vscode\extensions\napse.synthesis-basic-2.4.0\
#   macOS:   ~/.vscode/extensions/napse.synthesis-basic-2.4.0/
#   Linux:   ~/.vscode/extensions/napse.synthesis-basic-2.4.0/
```

## Project Structure

```
vscode-synthesis-basic/
├── language-configuration.json     # Brackets, comments, folding, word pattern
├── package.json                    # Extension manifest
├── syntaxes/
│   └── synthesis-basic.tmLanguage.json   # TextMate grammar
├── snippets/
│   └── synthesis-basic.code-snippets     # Code snippets (55+)
└── out/                            # Language server (JavaScript)
    ├── extension.js                # Activation entry point
    ├── parser.js                   # Regex-based line parser
    ├── symbolIndex.js              # Workspace symbol index
    ├── completionProvider.js       # Autocomplete provider
    ├── definitionProvider.js       # Go to Definition
    ├── referenceProvider.js        # Find All References
    ├── hoverProvider.js            # Hover information
    ├── signatureHelpProvider.js    # Parameter hints
    ├── documentSymbolProvider.js   # Document outline
    ├── workspaceSymbolProvider.js  # Workspace symbol search
    ├── codeLensProvider.js         # Inline code lenses
    ├── utils.js                    # Shared utilities
    └── types.js                    # Type interfaces
```

## License

MIT — see LICENSE file.

## References

- IBM 4680 BASIC Language Reference V1R2 (chapters 1–12)
- IBM 4680/4690 Store System documentation
- Digital Research CB86 compiler documentation
