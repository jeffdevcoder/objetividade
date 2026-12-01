# Objetividade

🔗 **Acesse:** [objetividade.dev](https://objetividade.dev)

Aplicação web de organização pessoal: tarefas do dia, finanças, estudos, ideias e metas num só lugar.

## Funcionalidades

- **Tarefas** — tarefas únicas ou recorrentes, subtarefas, tags com filtro, emojis, tarefas urgentes e reordenação arrastando.
- **Finanças** — entradas e saídas por categoria, lançamentos recorrentes e parcelados, gráfico por categoria e controle do que já foi pago.
- **Estudos** — matérias, registro de sessões e Pomodoro.
- **Ideias** — anotações com data opcional e contagem regressiva.
- **Metas** — metas com prazo e subtópicos, barra de progresso e comemoração ao conquistar.
- **Perfil** — estatísticas de uso, avatar e tema claro/escuro.
- **Conta** — cadastro com código de verificação por e-mail e recuperação de senha.

## Tecnologias

- **Backend:** Java 25, Spring Boot 4, Spring Security, Spring Data JPA, H2
- **Frontend:** React 19, Vite
- **Deploy:** Docker (imagem publicada no GHCR via GitHub Actions) rodando em AWS EC2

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
