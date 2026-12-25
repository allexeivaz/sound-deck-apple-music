# SoundDeck

App não oficial para ouvir Apple Music na Google TV, Android TV e Fire TV, usando só o controle remoto.

**[Baixar o APK](https://github.com/allexeivaz/apple-music-android-fire-tv/releases/latest/download/SoundDeck.apk)** · [Todas as versões](https://github.com/allexeivaz/apple-music-android-fire-tv/releases)

O SoundDeck abre o player web oficial (music.apple.com) e acrescenta o que falta para usá-lo na TV: navegação por setas, tela cheia com letra, teclas de mídia e música em segundo plano. O login, a assinatura e a proteção das músicas (DRM) continuam sendo os da Apple.

> Exige assinatura do Apple Music. Sem ela, a Apple toca só prévias. Este projeto não tem vínculo com a Apple.

## O que ele faz

- Navegação completa pelas setas do controle, com destaque visível no item em foco.
- "Tocando agora" em tela cheia, com capa, controles e letra sincronizada, quando a música tem letra.
- Mini player com aleatório, repetir, capa e som.
- Música continua ao sair do app e responde às teclas de mídia do controle.
- Menu de opções da música com OK longo: fila, playlist, créditos.
- Cursor na tela que liga sozinho no login.
- Abre na loja do país configurado na TV.

## Aparelhos

| Aparelho | Funciona? |
|---|---|
| Google TV e Android TV, Android 7.1 ou mais novo | Sim, com o Android System WebView atualizado |
| Fire TV com Fire OS 6 ou mais novo | Sim; em modelos simples as páginas demoram mais para abrir |
| Fire TV com Vega OS (ex.: Stick 4K Select) | Não: esse sistema não roda apps Android |

Testado em uma TV TCL (Android 12) e em um Fire TV Stick de 3ª geração (Fire OS 7). No Fire TV Stick foram testadas a abertura e a navegação; login, música completa, letra e segundo plano só foram testados na TCL.

## Instalar

O app não está em lojas. A TV vai pedir permissão para instalar apps de fontes desconhecidas.

### Pela própria TV

1. Instale na TV um app que baixe arquivos por endereço, como o Downloader.
2. Permita a instalação de apps desconhecidos para ele, nas configurações da TV. Na Fire TV, pode ser preciso ativar antes as opções do desenvolvedor.
3. Abra este endereço no app e confirme a instalação:

```
https://github.com/allexeivaz/apple-music-android-fire-tv/releases/latest/download/SoundDeck.apk
```

### Pelo computador

Com a depuração ADB ligada na TV e o `adb` instalado no computador:

```bash
adb connect IP_DA_TV:5555
```

```bash
adb install -r SoundDeck.apk
```

Desligue a depuração da TV quando terminar.

### Conferir o arquivo

SHA-256 do APK 1.2.8:

```
6d436263fc5c8d1b6d47e2dc2227ddc13a543c34f10d235b33c35843998617cd
```

### Atualizar

Instale a versão nova por cima da atual: o login é mantido. Se você compilou o app por conta própria, desinstale essa versão antes, porque a assinatura é diferente.

## Primeiro uso

1. Abra o SoundDeck e escolha **Iniciar sessão** no menu lateral.
2. O cursor aparece sozinho. Mova com as setas e clique com OK.
3. Entre com sua conta Apple. Os dados são digitados na página da Apple; o app não os lê nem guarda.

## Controle remoto

| Tecla | Ação |
|---|---|
| Setas / OK | Navegar / abrir ou tocar |
| Esquerda no conteúdo | Menu lateral |
| Esquerda no menu lateral | "Tocando agora" (ou mini player, sem música) |
| Cima no topo do menu lateral | Mini player: aleatório, voltar, tocar, pular, repetir, capa e som |
| OK na capa do mini player | "Tocando agora" em tela cheia, com letra |
| Direita no fim de uma fileira | Título da fileira (ver tudo) |
| OK longo em um item | Opções (fila, playlist, créditos...) |
| Voltar | Fecha menu, volta de página, vai ao menu lateral, sai |
| Voltar longo ou Menu | Vai à barra de reprodução de qualquer lugar; na barra, liga o cursor (repita para desligar) |
| Direita em uma música da lista | Vai à barra de reprodução |
| Play, avançar, retroceder | Controlam a música, também fora do app |

Na tela de login o cursor liga sozinho. Se a música estiver tocando ao sair, ela continua.

Em "Tocando agora", esquerda e direita escolhem o botão, cima vai à barra de tempo (onde esquerda e direita pulam 10 segundos) e Voltar fecha.

## Problemas comuns

| Problema | O que fazer |
|---|---|
| Só toca um trecho da música | Entre com uma conta que tenha assinatura do Apple Music |
| Tela com aviso de WebView | Instale ou atualize o Android System WebView na loja da TV |
| "Sem conexão com o Apple Music" | Confira a internet da TV e aperte OK para tentar de novo |
| As setas não chegam a um botão | Segure Voltar duas vezes (a primeira vai à barra, a segunda liga o cursor); segure de novo para desligar |
| Ícone com faixas cinza na Fire TV | Acontece com apps instalados fora da loja da Amazon; não afeta o uso |

## Privacidade e permissões

- O app não tem servidor próprio, anúncios nem coleta de dados. Ele se comunica com o site da Apple.
- Só abre páginas `https` da Apple. Câmera e microfone são sempre negados.
- Não baixa, não grava e não decifra músicas.

| Permissão | Para quê |
|---|---|
| Internet | Abrir o player da Apple |
| Serviço em primeiro plano e manter ativo | Continuar a música fora do app |
| Notificações | Mostrar a música que está tocando |

## Compilar

Requer JDK 17 e Android SDK 35.

```bash
./gradlew assembleDebug
```

O APK sai em `app/build/outputs/apk/debug/app-debug.apk`.

| Arquivo | Papel |
|---|---|
| `app/src/main/assets/tv.js` | Foco, menus, mini player, "Tocando agora" e letra. Se a Apple mudar o site, o ajuste é aqui |
| `MainActivity.kt` | WebView, teclas do controle, cursor e login |
| `PlaybackService.kt` | Sessão de mídia e música em segundo plano |

Histórico, regras e situação dos testes: [PROJETO.md](PROJETO.md).

## Créditos

A ideia de colocar uma interface de TV sobre o player web oficial da Apple já existia nestes projetos, que serviram de referência:

- [AMTV](https://github.com/megarohas/apple-music-android-tv), de **megarohas** (licença MIT): o projeto original.
- [encore](https://github.com/chris-elric/apple-music-android-tv), de **chris-elric** (licença MIT): derivado do AMTV.

Também foi consultada a documentação do [apple-music-tv](https://github.com/JObersi10/apple-music-tv), de **JObersi10** (licença GPL-3.0), que segue outro caminho técnico.

O código deste app foi escrito do zero: nenhum código, imagem ou APK desses projetos foi incluído. O Gradle Wrapper (`gradlew`) é do projeto Gradle, com licença Apache 2.0.

Apple Music é marca da Apple Inc. Este app não tem vínculo com a Apple nem com os autores acima.
