// Photos of the Táchira for the public website (04/12/2026: «ponle fotos a la página»). Free photos from Wikimedia
// Commons, loaded from there by the visitor's browser (nothing is copied into the repository) and always credited.
// They are landscapes and buildings, never people or the client's own material.

export const SCENERY_ORIGIN = 'https://upload.wikimedia.org';
/** YouTube's image host: the thumbnails of the home's «En la calle» (src/lib/web/channel-photos.ts). */
export const CHANNEL_IMAGE_ORIGIN = 'https://i.ytimg.com';

export type Scenery = { src: string; alt: string; caption: string; credit: string; license: string; href: string };

const thumb = (path: string, name: string, width: number) =>
  `${SCENERY_ORIGIN}/wikipedia/commons/thumb/${path}/${name}/${width}px-${name}`;

export const SCENERY = {
  paramo: {
    src: thumb('2/28', 'Paramo_Andino_Estado_Tachira.jpg', 1920),
    alt: 'Páramo andino del Táchira, con montañas y frailejones',
    caption: 'Páramo andino',
    credit: 'Nackort',
    license: 'CC BY-SA 3.0',
    href: 'https://commons.wikimedia.org/w/index.php?curid=33082866',
  },
  catedral: {
    src: thumb('9/9e', 'Catedral_de_San_Cristobal_15.jpg', 1280),
    alt: 'Catedral de San Cristóbal',
    caption: 'Catedral de San Cristóbal',
    credit: 'Guaiquerí',
    license: 'CC0',
    href: 'https://commons.wikimedia.org/w/index.php?curid=165802893',
  },
  catedralAlta: {
    src: thumb('a/a8', 'Catedral_de_San_Cristobal_13.jpg', 960),
    alt: 'Torre de la Catedral de San Cristóbal',
    caption: 'Catedral de San Cristóbal',
    credit: 'Guaiquerí',
    license: 'CC0',
    href: 'https://commons.wikimedia.org/w/index.php?curid=165802890',
  },
  porqueras: {
    src: thumb('2/2f', 'Capilla_del_parque_Las_Porqueras%2C_Paramos_las_Porqueras%2C_La_Grita_edo_Tachira..JPG', 1280),
    alt: 'Capilla del parque Las Porqueras, en los páramos de La Grita',
    caption: 'Las Porqueras, La Grita',
    credit: 'Shandee08',
    license: 'CC BY-SA 3.0',
    href: 'https://commons.wikimedia.org/w/index.php?curid=32505906',
  },
} satisfies Record<string, Scenery>;
