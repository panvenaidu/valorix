/** Where the game art comes from, and the sizes Valorix keeps of it. Shared by the site, the /art route and the build script. */
export const ART_ORIGIN = 'https://media.valorant-api.com/';
export const ART_WIDTHS = [160, 240, 320, 480, 640, 800, 960, 1280, 1920];
export const ART_PATH = /^[a-z]+(?:\/[a-z0-9-]+)+\.(?:png|jpe?g)$/;
