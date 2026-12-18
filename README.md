# Shadow Bot

Junção segura: base limpa (conexão, pareamento, reconexão) + menus/comandos/dados sanitizados.

## Ligar
```bash
npm install
npm start
```
Termux: `bash start.sh` depois do `npm install`.

Configure dono/número e chaves opcionais em `config.json`. Downloads/IA precisam de chave própria em `apiKeys`.
Comandos funcionam com prefixo `!` e também sem prefixo quando a primeira palavra é um comando conhecido.
Veja `COMANDOS.md` e `BLOQUEADOS.md`.
