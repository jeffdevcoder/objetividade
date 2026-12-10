# Objetividade

🔗 **Acesse:** [objetividade.dev](https://objetividade.dev)

Aplicação web e programa desktop de organização pessoal: tarefas do dia, finanças, estudos, ideias e metas num só lugar.

## Baixar o programa

| Sistema | Download |
|---|---|
| 🪟 **Windows** (10/11) | [Objetividade-windows.exe](https://github.com/jeffdevcoder/springboot-react-objetividade/releases/latest/download/Objetividade-windows.exe) |
| 🐧 **Linux** (Ubuntu/Debian) | [Objetividade-linux.deb](https://github.com/jeffdevcoder/springboot-react-objetividade/releases/latest/download/Objetividade-linux.deb) |

- **Windows:** abra o `.exe` e siga o instalador. Se aparecer o aviso do SmartScreen, clique em *Mais informações → Executar assim mesmo*.
- **Linux:** `sudo apt install ./Objetividade-linux.deb` (na pasta onde o arquivo foi baixado).

Para atualizar, clique em **Verificar se há atualização** no topo do programa (é a única função que usa a internet, e só quando clicada) ou baixe e instale a versão nova por cima. Seus dados são mantidos. Todas as versões ficam em [Releases](https://github.com/jeffdevcoder/springboot-react-objetividade/releases).

## Documentação

📄 [Baixar a documentação (PDF)](https://github.com/jeffdevcoder/springboot-react-objetividade/raw/main/docs/Objetividade-Documentacao.pdf) — ou [ver no GitHub](docs/Objetividade-Documentacao.pdf).

## Funcionalidades

- **Tarefas** — tarefas únicas ou recorrentes, subtarefas, tags com filtro, emojis, tarefas urgentes e reordenação arrastando.
- **Finanças** — entradas e saídas por categoria, lançamentos recorrentes e parcelados, gráfico por categoria e controle do que já foi pago.
- **Estudos** — matérias, registro de sessões e Pomodoro.
- **Ideias** — anotações com data opcional e contagem regressiva, reordenação arrastando e caixinha para marcar como colocada em prática (abas *Minhas ideias* / *Colocadas em prática*, com estatística no Perfil).
- **Metas** — metas com prazo e subtópicos, barra de progresso e comemoração ao conquistar.
- **Perfil** — estatísticas de uso, foto de perfil (avatares prontos ou foto própria, com opção de excluir) e tema claro/escuro.
- **Conta** — cadastro com código de verificação por e-mail e recuperação de senha.
- **Dados** — em *Configurações de conta*, "Salvar informações" baixa um arquivo `.json` com todos os seus dados e "Importar dados" restaura esse arquivo (substituindo os dados atuais).

## Tecnologias

- **Backend:** Java 25, Spring Boot 4, Spring Security, Spring Data JPA, H2
- **Frontend:** React 19, Vite
- **Deploy:** Docker (imagem publicada no GHCR via GitHub Actions) rodando em AWS EC2; o servidor se atualiza sozinho a cada push na `main` (fluxo na documentação, seção 7)

## Rodando localmente

Backend (porta 8080):

```bash
cd backend
./mvnw spring-boot:run
```

Frontend (porta 5173, com proxy de `/api` para o backend):

```bash
cd frontend
npm install
npm run dev
```

Para o envio de e-mails, crie `backend/mail.local.properties` com as credenciais SMTP (o arquivo é ignorado pelo git).

## Docker

```bash
docker build -t objetividade .
docker run -p 8080:8080 -v ./data:/data -e SPRING_DATASOURCE_URL=jdbc:h2:file:/data/checklist objetividade
```

## Programa desktop (Windows/Linux)

O Objetividade também roda como programa instalado, com janela própria (Electron) e sem precisar de servidor nem navegador. O instalador já traz o Java: ao abrir, o programa inicia o backend em `127.0.0.1:47821` por trás da janela e o encerra ao fechar. Os dados ficam num banco local em `%APPDATA%\Objetividade\dados` (Windows) ou `~/.config/Objetividade/dados` (Linux). O programa funciona totalmente offline: o cadastro não pede código por e-mail e não existe "Esqueceu a senha?".

Para gerar o instalador (no próprio sistema de destino, com JDK 25 e Node 24; no Windows, pelo Git Bash):

```bash
desktop/build.sh 1.0.2
```

Saída em `desktop/dist/`: `Objetividade-windows.exe` ou `Objetividade-linux.deb` (sem a versão no nome, para os links de download acima sempre apontarem para a mais nova). Para publicar uma versão, crie uma tag `v*` (ex.: `git tag v1.0.2 && git push --tags`): o workflow *Executável desktop* gera os dois instaladores e os anexa na release, e os links passam a baixar essa versão.
