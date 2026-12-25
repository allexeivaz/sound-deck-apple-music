# TV Music Player

App não oficial para ouvir Apple Music em Google TV / Android TV e Fire TV (Fire OS).
Ele abre o player web oficial (music.apple.com) e acrescenta navegação por controle
remoto, teclas de mídia e reprodução em segundo plano. O DRM e o login são os da Apple.
Exige assinatura do Apple Music. Sem vínculo com a Apple.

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
| Voltar longo ou Menu | Liga/desliga o cursor |
| Play, avançar, retroceder | Controlam a música, também fora do app |

Na tela de login o cursor liga sozinho. Se a música estiver tocando ao sair, ela continua.

Histórico, regras e situação dos testes: [PROJETO.md](PROJETO.md).

## Aparelhos

- Google TV / Android TV com Android 7.1 ou mais novo e WebView atualizado.
- Fire TV com **Fire OS** 6 ou mais novo.
- Fire TV com **Vega OS** (ex.: Stick 4K Select) não roda apps Android.

## Compilar e instalar

Requer JDK 17 e Android SDK 35.

```bash
./gradlew assembleDebug
adb connect IP_DA_TV
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

## Código

- `app/src/main/assets/tv.js`: foco, menus e leitura do estado do player. Se a Apple mudar o site, o ajuste é aqui.
- `MainActivity.kt`: WebView, teclas, cursor, login. `PlaybackService.kt`: sessão de mídia e segundo plano.

## Créditos

A ideia de colocar uma interface de TV sobre o player web oficial da Apple já existia nestes projetos, que serviram de referência:

- [AMTV](https://github.com/megarohas/apple-music-android-tv), de **megarohas** (licença MIT): o projeto original.
- [encore](https://github.com/chris-elric/apple-music-android-tv), de **chris-elric** (licença MIT): derivado do AMTV.

Também foi consultada a documentação do [apple-music-tv](https://github.com/JObersi10/apple-music-tv), de **JObersi10** (licença GPL-3.0), que segue outro caminho técnico.

O código deste app foi escrito do zero: nenhum código, imagem ou APK desses projetos foi incluído. O Gradle Wrapper (`gradlew`) é do projeto Gradle, com licença Apache 2.0.

Apple Music é marca da Apple Inc. Este app não tem vínculo com a Apple nem com os autores acima.
