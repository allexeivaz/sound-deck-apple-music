# SoundDeck: histórico e regras

Registro do que foi feito e do que respeitar ao mexer no projeto. Para instalar e usar, veja o [README](README.md).

## O que é

App Android para ouvir Apple Music na Google TV e na Fire TV com o controle remoto. Não há app oficial da Apple para essas TVs (pesquisa de 25/12/2026).

**Decisão principal:** o app abre o player web oficial (music.apple.com) em um WebView e acrescenta uma camada de TV. Login, assinatura e DRM continuam sendo os da Apple. Existem projetos que decifram as músicas por conta própria; esse caminho foi descartado.

## Como o código se divide

| Arquivo | Papel |
|---|---|
| `app/src/main/assets/tv.js` | Foco, destaque, menus, mini player, tela "Tocando agora" e letra |
| `MainActivity.kt` | WebView, teclas do controle, cursor, login, tela de erro |
| `PlaybackService.kt` | Música fora do app, notificação e teclas de mídia |
| `Player.kt` | Liga a tela ao serviço |
| `CursorView.kt` | Cursor usado na tela de login |

A cada segundo, o app chama `__tv.state()` na página para saber o que está tocando. As teclas chamam `__tv.move()`, `select()`, `options()` e `back()`.

## O que foi feito (25/12/2026)

### 1.0.0: primeira versão e ajustes com uso real
- Navegação por setas, menu de opções, busca, login com cursor automático e segundo plano.
- Abre na loja do país da TV. Antes caía na dos EUA e mostrava a faixa de escolha de país.
- Cursor do login mais rápido.
- Borda vermelha trocada por zoom leve e fundo claro.
- Menos cliques: a seta não para nos títulos, o foco entra no conteúdo depois do menu e playlists começam no botão de tocar.
- Menu lateral rola até o fim e os itens fixados abrem com OK.
- A música continua ao sair do app.
- Resposta às teclas mais rápida: de cerca de 97 ms para cerca de 55 ms por toque na TV TCL.

### 1.1.0: tela "Tocando agora"
- Capa grande e controles à esquerda, letra sincronizada à direita, fundo com as cores da capa (modelo: app Música do Mac).
- A letra vem da Apple, pela conta conectada. Sem letra, a capa fica centralizada.
- Após 12 segundos sem tecla, os controles somem para não marcar a tela.

### 1.1.1: mini player
- Aleatório, voltar, tocar, pular, repetir, capa e som selecionáveis. OK na capa abre a tela cheia.

### 1.1.2 e 1.1.3: Fire TV
- Tema escuro em WebViews antigos, que sempre pediam o claro. A forma usada na 1.1.2 travava o Stick (cerca de 100 ms por regra de estilo alterada); na 1.1.3 as regras são copiadas para um bloco só.
- O app só consulta a página de novo depois da resposta anterior, e descarta setas quando duas já estão na fila.

### 1.1.4 a 1.1.6: travamento ao trocar de página
- **Causa:** o site consulta o estilo de cada capa carregada, e cada consulta recalcula a página inteira. Na Google TV, a tela chegou a parar por 38 segundos.
- **Correção:** resposta direta para essas consultas e só as primeiras fileiras na tela; as outras entram ao descer.
- Indicador de carregamento quando a página demora mais de 0,6 s para responder.
- Aleatório e repetir ficam azuis só quando ativos, sem o quadrado azul em volta.
- 1.1.6: ao descer rápido, o foco não cai mais no mini player antes do fim da página.

### 1.1.7 a 1.2.0: navegação mais leve e destaque visível
- Contorno branco no cartão em foco. Em "Agora no ar" (Rádio), cada estação tinha duas paradas, e a primeira era o botão "⋯"; agora é uma só.
- A tela acompanha o foco na hora. A rolagem suave era cancelada pela seta seguinte e o foco ficava fora da tela.
- Menu lateral com desfoque, como na web (sólido na Fire TV), e o cartão em foco não fica mais escondido atrás dele.
- Fileiras preparadas adiantado, quando nenhuma tecla está sendo apertada: revelar uma custa cerca de 0,3 s.
- `AudioContext` desligado: só serve às prévias de quem não assina, e parava a TV por mais de 1 s ao abrir playlists.

### 1.2.1 a 1.2.6: ícone e nome
- Nas TVs, o app aparece como "Apple Music", com o logo. Isso fica em `app/src/debug/`, fora do repositório público, porque são marcas da Apple. Quem compilar pelo GitHub vê "SoundDeck" e o ícone próprio.
- A Fire TV mostra um quadrado com faixas cinza para qualquer app instalado fora da loja da Amazon. Foram testados `banner` e `logo`, no app e na tela principal, sem efeito.
- A Fire TV guarda o ícone pelo identificador do app, mesmo depois de reinstalar. Por isso ela usa uma versão própria (`-PfireTv`, identificador `br.com.tvmusic.player.fire`). Trocar o ícone de novo exige outro identificador e novo login.

### 1.2.7: SoundDeck, APK público e páginas claras
- O nome público passou de "TV Music Player" para SoundDeck. O identificador (`br.com.tvmusic.player`) não mudou.
- Primeiro APK público, com assinatura definitiva, sem logos da Apple e sem modo de depuração.
- Playlists e álbuns de capa clara deixam a página clara (`is-light-theme` no site), e o menu lateral, sempre escuro, ficava com texto preto. O menu agora mantém o texto claro, e o foco escurece nessas páginas.

### 1.2.8: atalhos para a barra de reprodução
- Antes, sem passar pelo menu lateral, só se chegava à barra no fim da página. Agora basta segurar Voltar (ou Menu) em qualquer lugar, ou apertar a direita em uma música da lista. Voltar ou cima devolve ao mesmo item.
- Nas fileiras de cartões a direita não vai à barra, para quem segura a seta não cair nela sem querer.

### 1.2.9: capa parada na troca de música
- Em "Tocando agora", a capa ia para o centro a cada troca e voltava quando a letra chegava. Agora só vai para o centro depois de confirmar que não há letra (duas tentativas). Testado com quatro trocas reais na Google TV e com trocas simuladas, inclusive sem letra, na Fire TV.

## Controle remoto

| Tecla | Ação |
|---|---|
| Setas / OK | Navegar / abrir ou tocar |
| Esquerda no conteúdo | Menu lateral |
| Esquerda no menu lateral | "Tocando agora" (ou mini player, sem música) |
| Cima no topo do menu lateral | Mini player |
| Direita no fim da fileira | Título da fileira (ver tudo) |
| OK longo | Opções da música |
| Voltar | Fecha, volta ou sai |
| Voltar longo ou Menu | Barra de reprodução; se já está nela, liga o cursor (repetir desliga) |
| Direita em uma música da lista | Barra de reprodução |

Em "Tocando agora": esquerda e direita escolhem o botão, cima vai à barra de tempo (esquerda e direita pulam 10 s) e Voltar fecha.

## Situação dos testes

Versão 1.2.9 instalada nas duas TVs em 25/12/2026; desde a 1.2.0 mudaram o ícone, o nome, as cores nas páginas claras, os atalhos para a barra e a troca de música em "Tocando agora". Um número entre parênteses marca a versão em que o item foi testado, sem repetição depois.

| Item | Google TV (TCL, Android 12) | Fire TV Stick 3ª geração (Fire OS 7) |
|---|---|---|
| Setas e OK (teclas enviadas pelo Mac) | Funciona | Funciona |
| Resposta à seta | 0,1 s em geral, 0,18 s no pior caso | 1 a 2 s, incluindo o envio da tecla pelo Mac |
| Troca de página, maior parada medida | 2,2 s em Rádio; playlists até 0,8 s, álbum ou playlist do catálogo 2,7 s, Novidades 5 s (1.1.9) | 3 s em Rádio, 9,7 s em Novidades (1.1.6) |
| Descer até a última fileira | Funciona (1.1.6) | Não testado |
| Playlist do menu lateral | Funciona (1.1.5) | Depende do login |
| DRM | Funciona (1.1.1) | Disponível |
| Login e música completa | Funciona (1.1.1) | Não testado |
| Música fora do app | Funciona (1.1.1) | Não testado |
| Mini player e "Tocando agora" com letra | Funciona (1.1.1) | Não testado |
| Atalhos para a barra | Funciona (1.2.8) | Funciona (1.2.8) |
| Menu e foco em página clara | Não testado | Funciona (1.2.7) |
| APK público: abrir e navegar | Não testado | Funciona (1.2.7) |
| Ícones azuis quando ativos | Testado só no Chrome | Testado só no Chrome |

## Regras

### Do produto
1. Não decifrar, baixar nem gravar músicas. A reprodução é sempre a do player da Apple.
2. Não guardar nem registrar senha, código ou token da conta. O login acontece só na página da Apple.
3. Só páginas `https` de `apple.com` abrem no app. Câmera e microfone são sempre negados; só o DRM é liberado.
4. Uso pessoal, sem vínculo com a Apple. Publicar em loja exige avaliar antes as regras e marcas da Apple.

### Do código
1. Se a Apple mudar o site e algo quebrar, comece pelos seletores em `tv.js`.
2. Alguns botões do site só respondem a toque real (menu de opções, itens fixados, campo de busca). Nesses casos `tv.js` devolve `{tap: [x, y]}` e o Android toca no ponto.
3. O mini player tem ordem fixa própria (`BAR`). Não use nele a busca genérica de foco: a página empilha botões e o controle de volume prende as setas.
4. Não remova o atalho de `getComputedStyle` nem o limite de fileiras (`data-tv-show`) em `tv.js`: sem eles a TV trava ao trocar de página.
5. Pense na TV fraca: `backdrop-filter` só no menu lateral, nada de `filter` animado, de trocar folhas de estilo durante o uso ou medir a página inteira a cada tecla.
6. O WebView não é avisado quando o app sai da tela (`PlayerWebView`). Se isso for removido, a música pausa.
7. A cada versão, aumente `versionCode` e `versionName` em `app/build.gradle.kts`.

### Dos testes
1. Sem login, a Apple toca só prévias e abre um convite para entrar depois de um tempo. Isso não é defeito do app.
2. Depois de instalar, espere uns 3 segundos antes de abrir; abrir antes fecha o app.
3. Reinstalar interrompe a música, mas mantém o login. Desinstalar apaga o login.
4. Teste com o controle da própria TV, não só no computador.
5. Desligue a depuração da TV quando terminar.

## Compilar e instalar

Ferramentas instaladas neste Mac pelo Homebrew: JDK 17, Gradle e Android SDK 35.

Para a Fire TV, acrescente `-PfireTv`. Se a compilação falhar com nomes como "arquivo 2", a pasta está sendo sincronizada: acrescente `-PbuildRoot=/pasta/fora/de/Documentos` (o APK sai em `app/outputs/apk/debug/` dentro dela).

```bash
JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home ./gradlew assembleDebug lintDebug
```

```bash
/opt/homebrew/share/android-commandlinetools/platform-tools/adb connect IP_DA_TV:5555
```

```bash
/opt/homebrew/share/android-commandlinetools/platform-tools/adb -s IP_DA_TV:5555 install -r app/build/outputs/apk/debug/app-debug.apk
```

### Publicar uma versão

A chave fica só neste Mac, em `~/.android/tvmusic-release.jks` e `~/.android/tvmusic-release.properties`. Guarde uma cópia dos dois: sem eles não dá para atualizar o app de quem já instalou. Nunca envie esses arquivos ao GitHub.

```bash
JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home ./gradlew assembleRelease lintRelease
```

Renomeie `app/build/outputs/apk/release/app-release.apk` para `SoundDeck.apk`, porque o link do README depende desse nome, anexe-o a uma nova Release e atualize o SHA-256 no README.

## Pendências

- Fire TV: entrar na conta e testar música completa, letra e segundo plano. Novidades ainda pode parar por quase 10 s.
- Fire TV com Vega OS não roda este app.
- Nas TVs do dono o app usa assinatura de teste. O APK público usa outra: na Google TV, instalar um exige desinstalar o outro.
- Código em https://github.com/allexeivaz/apple-music-android-fire-tv (público). O APK público vai em Releases; os das TVs, com o logo da Apple, não.
