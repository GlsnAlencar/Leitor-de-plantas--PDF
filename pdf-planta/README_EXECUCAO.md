# Execução local

Para carregar plantas em PDF de até 200 MB, inicie o servidor PHP com limites compatíveis:

```powershell
php -d upload_max_filesize=200M -d post_max_size=220M -d memory_limit=512M -S 127.0.0.1:9010 -t pdf-planta
```

Abra:

```text
http://127.0.0.1:9010/
```

O arquivo `.user.ini` também registra esses limites para ambientes PHP que respeitam configuração por diretório. No servidor embutido do PHP, mantenha os parâmetros `-d` no comando de inicialização.
