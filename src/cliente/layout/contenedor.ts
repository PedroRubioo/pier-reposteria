// Contenedor común del área cliente (Diseno_Panel_Cliente.md §1.2 y §3.2):
// 1280 px, 1440 px desde 1536 y 1640 px desde 1800. Lo usan el encabezado,
// el pie y las páginas, así sus bordes alinean (antes, a 1920 el logo quedaba
// en x≈320 y el contenido en x≈410). Los formularios ponen adentro un ancho
// menor (max-w-2xl o max-w-3xl).
export const CONTENEDOR = 'mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8 2xl:max-w-[1440px] min-[1800px]:max-w-[1640px]';
