# hilogenerator

El **Hilo Generator**: el carrusel entero en una sola página. Una portada y las
slides que hagan falta, cada una con su imagen o su vídeo, a **1080 × 1440**
(3:4).

No hay PSD detrás. Las medidas salen de las dos piezas de referencia —la portada
«Otro año con polémicas…» y la slide «Un fallo impide completar…»— y están
todas en `src/format.ts`, al mismo 3:4 (1080 × 1440) que ellas.

## NEW, CLASSIC y TIKTOK

Encima de PORTADA / SLIDE se elige el aspecto, **en cada pieza**: cambiarlo
solo toca la abierta, y un mismo hilo puede mezclar los tres. Una pieza nueva
arranca con el aspecto de la que estaba abierta.

- **NEW** es lo de abajo: el texto sobre la imagen, con su banda negra y su
  difuminado.
- **CLASSIC** es lo de antes: una banda blanca arriba con el texto en negro,
  centrado, en SF Pro Display Medium (la del Meme Generator), y la imagen
  debajo, sin difuminado. Con dos imágenes, la junta es blanca, de 9 px. Las
  medidas salen de la referencia «Estas historias de amor tuvieron un final que
  parece imposible»: 84,5 px de cuerpo, la primera línea a 80 px del filo y la
  imagen empezando en y = 433. **La banda es siempre la de tres líneas**: con
  una o dos, el texto se centra en ella y la imagen empieza en el mismo sitio
  en todas las piezas; con más de tres, la banda crece.

En CLASSIC hay un solo texto, el de arriba, con las mismas marcas
(`*resaltado*` en rojo de partida, `+destacado+` más grande) y la misma barra de
tamaño. Portada y slide salen iguales: la flecha se escribe en el texto
(«-->»). Los márgenes que cuentan son el superior, el lateral y el blanco entre
el texto y la imagen.

**TIKTOK** es el rótulo de TikTok: la imagen ocupa toda la pieza y el texto va
suelto encima, centrado, en TikTok Sans (la letra de la app), a 72 px de partida
como en la referencia «un random VARIOS días cualquiera:». El texto **se coge y
se arrastra a cualquier sitio** de la vista previa, sin salirse del lienzo; la
rueda o el pellizco sobre él cambian su tamaño. Como en Photoshop, al pasar cerca
del centro del lienzo, a lo ancho o a lo alto, se queda pegado y sale una guía
rosa; seguir arrastrando lo despega. Las guías solo se ven en la previa. En cada pieza hay dos casillas:

- **Trazo**: borde negro alrededor de la letra. Los emojis no lo llevan.
- **Fondo**: una caja redondeada detrás de cada línea, del color del texto, y
  la letra pasa a negro o blanco, la que se lea mejor (como en la app). Al marcarlo se
  quita el trazo; se puede volver a poner a mano.

Las marcas `*resaltado*` y `+destacado+` funcionan igual. El margen lateral
decide hasta dónde llega cada línea antes de partirse. «↺ TODO POR DEFECTO»
devuelve también el texto a su sitio.

Cambiar de aspecto devuelve las medidas de esa pieza a las de partida del
nuevo; el texto, los archivos y los encuadres se quedan.

Los **colores** van por aspecto: cada uno arranca con los suyos (blanco y
amarillo en NEW y TIKTOK, negro y rojo en CLASSIC), y cambiar un color en una
pieza lo cambia en todas las de su mismo aspecto.

## Alineación

Debajo del texto, **CENTRADO / IZQUIERDA**, en cada pieza y en los tres
aspectos. Arranca en lo de siempre: centrado, salvo la slide de NEW, que va a
la izquierda. Cambiar de tipo o de aspecto lo devuelve a ese valor.

- En **NEW**, a la izquierda es pegado al margen lateral.
- En **CLASSIC** y **TIKTOK** el bloque sigue en su sitio y las líneas se
  alinean entre sí por la izquierda, tomando como referencia la más larga.

## Emojis

En los dos aspectos los emojis se pintan con **Noto Color Emoji**, la de
Google: a color y iguales en cualquier equipo (sin ella, Windows los pinta
planos). Es la misma en las cuatro herramientas (`comun/emoji.ts`). El
navegador baja solo el trozo de la fuente con los emojis que se usan, la
primera vez que aparecen, y al exportar se espera a que esté.

## Portada y slide (NEW)

| | Portada | Slide |
| --- | --- | --- |
| Letra | Anton | Poppins Bold |
| Caja | todo en mayúsculas | tal cual se escriba |
| Alineación de partida | centrada | a la izquierda |
| Cuerpo de partida | 101 px | 64 px |
| Al pie | la flecha rosa (casilla «Flecha» para quitarla) | nada |

El hilo arranca con una portada y lo que se añade con el `+` son slides, pero el
tipo se cambia en cualquier pieza.

Junto a la tira, **Nuevo hilo · Duplicar · Eliminar**. «Duplicar» copia la
pieza abierta —texto, medidas, encuadres, imágenes o vídeo— y la pone justo
detrás, ya abierta. La copia es independiente: tocarla o eliminar el original
no afecta a la otra.

## Las dos marcas del texto

Son independientes y se pueden anidar:

- `*resaltado*` cambia **el color**. El tamaño no lo toca.
- `+destacado+` cambia **el tamaño**, lo que diga la barra «Tamaño del
  +destacado+» (167 % de partida). El color no lo toca.

```
+*Es oficial:*+
Habrá *huelga general*
el 11 de noviembre
```

«ES OFICIAL:» sale grande y amarillo; «HUELGA GENERAL», amarillo al cuerpo de su
línea. Un `+` o un `*` suelto, sin pareja que lo cierre, se escribe tal cual.

## El texto y su difuminado

El texto va **abajo**. Arriba es opcional: sale al abrir el apartado «Texto
superior» y se quita al plegarlo.

Cada texto trae su banda: negro macizo detrás de las letras y un difuminado en
el filo que da a la imagen. **Solo hay banda donde hay texto** —abajo con el de
abajo, arriba con el de arriba—, y sin texto la imagen llega al borde.

La imagen se encaja en la ventana que queda entre las bandas, así que mover un
margen o alargar un texto la reencuadra sola.

En la portada, la flecha va fija, a 53 px del filo de abajo: mover el texto o
su margen no la arrastra. La casilla «Flecha», que solo sale en portada, la
quita.

## Añadir la imagen o el vídeo

Pulsando la vista previa mientras está vacía, con el botón del panel, soltando
el archivo en cualquier parte de la ventana o pegándolo del portapapeles
(Ctrl+V). Varios archivos de una vez abren una slide por archivo.

## Dos imágenes

Como en News Maker: con una ya puesta, «Añadir nueva imagen» parte la ventana
en dos, mitad y mitad, con una raya negra en la junta. Cada una se encuadra por
su cuenta, y el zoom y el volteo le hablan a la última que se haya tocado.

Una de las dos puede ser un vídeo, pero **solo una**: el motor monta un vídeo
con una capa encima, y la imagen fija de la otra mitad viaja en esa capa.

## Mosca

Opcional, en su apartado: sale al abrirlo y se quita al plegarlo. Es un círculo
con el aro **del color del resaltado**.

- **Sin imagen** es solo el aro, para señalar algo de la foto. Se coge por el
  aro; lo de dentro sigue siendo la foto y se encuadra como siempre.
- **Con imagen** es la mosca de News Maker: la imagen recortada en círculo. Con
  los dos botones se elige si el gesto mueve la mosca o encuadra lo de dentro.

## Lo que se mueve

- **Márgenes**: inferior, superior y lateral, con su barra. El inferior y el
  superior también arrastrando el texto sobre la vista previa.
- **Negro sobre el texto**: cuánto negro macizo queda entre el texto y el
  difuminado, o sea, dónde empieza a verse la imagen.
- **Imagen o vídeo**: se arrastra para encuadrar; la rueda o el pellizco lo
  amplían por donde se apunta. Se voltea con el botón de la esquina. También
  se puede **achicar** por debajo de su encaje, hasta el 30 %, para que quepa
  entera: lo que queda libre en su hueco sale en **blanco**, en la previa, en
  el PNG y en el MP4, y la imagen se mueve por dentro del hueco sin salirse.
  El cuadrito junto al botón de voltear cambia ese fondo a **negro** y vuelta,
  en cada pieza.
- **Recorte**: el botón de las escuadras, junto al del fondo, abre la
  herramienta de recorte, como la de Photoshop. La imagen se ve entera en su
  hueco, con el trozo que se queda marcado por una línea de puntos, los tercios
  y ocho tiradores; lo de fuera se oscurece. Se tira de un lado para cortar en
  horizontal o en vertical, de una esquina para las dos cosas a la vez, o se
  arrastra el marco entero. Al cerrarla (el mismo botón, Intro o Escape) la
  pieza usa solo el trozo, que se encuadra, se achica y se mueve como
  cualquier imagen. Con la herramienta abierta sale además «↺» para volver a
  la imagen entera. Cada imagen guarda su recorte, también en el historial y
  al duplicar. Solo para imágenes: con vídeo no sale.
  Al arrastrarla tiene el mismo imán que el texto de TIKTOK: su centro se pega
  al centro del lienzo y al de su hueco, con la guía rosa, y seguir
  arrastrando la despega. Solo se pega donde de verdad puede quedarse.
- **Cuerpo de letra**: con su barra, o con la rueda y el pellizco sobre el texto.

Cada barra que se haya movido de su sitio enseña a su lado un **«↺ por
defecto»** que la devuelve a su valor de partida, solo a ella. En la del tamaño
de la imagen, además la recentra.

Debajo de PORTADA / SLIDE hay un **«↺ TODO POR DEFECTO»** que devuelve de una
vez todas las medidas y el encuadre de la pieza abierta. No toca el texto, los
archivos ni la posición de la mosca.

## Vídeo

Las mismas herramientas que el Video Meme Generator, y el mismo motor
(`comun/encode.ts`): reproducir la previa, elegir fotograma, **recortar** el
tramo, **voltear** y montar el MP4 en el navegador. Se monta con el codificador
del propio navegador, con la tarjeta gráfica (unos segundos por pieza), y con
ffmpeg de respaldo si el navegador no puede con ese vídeo. Una pieza con vídeo
sale en MP4; el resto, en PNG.

## Generar

«GENERA EL HILO» monta todas las piezas en orden y las deja abajo, cada una con
su descarga y un «Descargar todo». Los archivos salen numerados
(`hilo-01-portada.png`, `hilo-02.mp4`…), que es el orden del carrusel.

Los textos de todo el hilo se revisan con LanguageTool en una sola consulta.

## Historial

Es el historial común del taller (`comun/historial.ts`), el mismo que usan las
otras tres herramientas.

El hilo se guarda solo mientras se trabaja, en el propio navegador
(IndexedDB): textos, medidas, encuadres y también las imágenes y los vídeos.
Nada sale del equipo.

- **Volver atrás o recargar** deja el hilo como estaba: la pestaña recuerda
  cuál tenía abierto.
- **Una visita nueva** empieza en blanco, con «Últimos hilos» debajo para abrir
  cualquiera de los 10 más recientes o borrarlo.
- Los hilos guardados antes de pasar al historial común se siguen abriendo.
- **«Nuevo hilo»** empieza otro sin perder el que había, que se queda en la
  lista.

Lo que no se guarda son las piezas ya generadas: se vuelven a sacar con
«GENERA EL HILO». Si el navegador no deja usar IndexedDB —algunas ventanas
privadas—, la herramienta funciona igual, solo que sin historial.

## Archivos

| Archivo | Qué hay dentro |
| --- | --- |
| `src/format.ts` | Lienzo, letras, cuerpos, márgenes y bandas. |
| `src/render.ts` | Composición del texto, bandas, encuadre y dibujo. |
| `src/main.ts` | El hilo, la tira de piezas, los gestos y la exportación. |
