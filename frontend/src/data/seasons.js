// Fuentes de tendencia: Pantone 2025, WGSN SS25/AW25, pasarelas Milán/París
// fit: ⭐⭐⭐ = perfecto para la sub-estación · ⭐⭐ = usable · ⭐ = con cuidado
export const trendColors2025 = {
    ss25: {
        label: "Primavera-Verano",
        colors: [
            { name: "Mantequilla",       hex: "#F5E6A3" },
            { name: "Melocotón Fuzz",    hex: "#FFBE98" },
            { name: "Coral Blush",       hex: "#F28A6E" },
            { name: "Azul Powder",       hex: "#B0CCE1" },
            { name: "Lavanda Digital",   hex: "#C9B8D8" },
            { name: "Verde Salvia",      hex: "#8DAE8B" },
            { name: "Verde Jade",        hex: "#61A28A" },
            { name: "Azul Cerúleo",      hex: "#9BB7D4" },
            { name: "Terracota",         hex: "#C2714F" },
            { name: "Canela",            hex: "#C17B4B" },
            { name: "Eléctrico",         hex: "#3A6FD8" },
            { name: "Fucsia Brillante",  hex: "#E31C79" },
            { name: "Vainilla",          hex: "#F3E5AB" },
            { name: "Blanco Hielo",      hex: "#EEF1F0" },
        ]
    },
    aw25: {
        label: "Otoño-Invierno",
        colors: [
            { name: "Mocha Mousse",      hex: "#A07850" }, // Pantone Color of the Year 2025
            { name: "Azul Medianoche",   hex: "#1C2B5E" },
            { name: "Borgoña",           hex: "#722F37" },
            { name: "Verde Bosque",      hex: "#2D5A3D" },
            { name: "Caramelo",          hex: "#C68B59" },
            { name: "Gris Pizarra",      hex: "#708090" },
            { name: "Crema Marfil",      hex: "#F5F0E8" },
            { name: "Ciruela",           hex: "#6B2D5E" },
            { name: "Óxido",             hex: "#B5451B" },
            { name: "Coñac",             hex: "#9E5B2F" },
            { name: "Azul Cobalto",      hex: "#1A4FC4" },
            { name: "Rosa Antiguo",      hex: "#C4847A" },
            { name: "Champagne",         hex: "#E8D5B0" },
            { name: "Chocolate",         hex: "#7B3F00" },
        ]
    }
};

// fit por sub-estación: índices de colores de trendColors2025 que mejor combinan
// ss25 keys → índices del array ss25.colors (0-based)
// aw25 keys → índices del array aw25.colors (0-based)
export const seasonTrendFit = {
    "Primavera Clara": {
        ss25: [
            { idx: 0,  fit: 3 }, // Mantequilla ⭐⭐⭐
            { idx: 1,  fit: 3 }, // Melocotón Fuzz ⭐⭐⭐
            { idx: 12, fit: 3 }, // Vainilla ⭐⭐⭐
            { idx: 5,  fit: 2 }, // Verde Salvia ⭐⭐
            { idx: 13, fit: 2 }, // Blanco Hielo ⭐⭐
        ],
        aw25: [
            { idx: 6,  fit: 3 }, // Crema Marfil ⭐⭐⭐
            { idx: 12, fit: 3 }, // Champagne ⭐⭐⭐
            { idx: 11, fit: 2 }, // Rosa Antiguo ⭐⭐
            { idx: 4,  fit: 2 }, // Caramelo ⭐⭐
            { idx: 0,  fit: 1 }, // Mocha Mousse ⭐
        ]
    },
    "Primavera Verdadera": {
        ss25: [
            { idx: 0,  fit: 3 }, // Mantequilla ⭐⭐⭐
            { idx: 2,  fit: 3 }, // Coral Blush ⭐⭐⭐
            { idx: 5,  fit: 3 }, // Verde Salvia ⭐⭐⭐
            { idx: 9,  fit: 2 }, // Canela ⭐⭐
            { idx: 10, fit: 2 }, // Eléctrico ⭐⭐
        ],
        aw25: [
            { idx: 4,  fit: 3 }, // Caramelo ⭐⭐⭐
            { idx: 8,  fit: 3 }, // Óxido ⭐⭐⭐
            { idx: 9,  fit: 3 }, // Coñac ⭐⭐⭐
            { idx: 0,  fit: 2 }, // Mocha Mousse ⭐⭐
            { idx: 3,  fit: 2 }, // Verde Bosque ⭐⭐
        ]
    },
    "Primavera Brillante": {
        ss25: [
            { idx: 10, fit: 3 }, // Eléctrico ⭐⭐⭐
            { idx: 11, fit: 3 }, // Fucsia Brillante ⭐⭐⭐
            { idx: 2,  fit: 3 }, // Coral Blush ⭐⭐⭐
            { idx: 6,  fit: 2 }, // Verde Jade ⭐⭐
            { idx: 0,  fit: 2 }, // Mantequilla ⭐⭐
        ],
        aw25: [
            { idx: 10, fit: 3 }, // Azul Cobalto ⭐⭐⭐
            { idx: 1,  fit: 3 }, // Azul Medianoche ⭐⭐⭐
            { idx: 8,  fit: 3 }, // Óxido ⭐⭐⭐
            { idx: 2,  fit: 2 }, // Borgoña ⭐⭐
            { idx: 7,  fit: 2 }, // Ciruela ⭐⭐
        ]
    },
    "Verano Claro": {
        ss25: [
            { idx: 3,  fit: 3 }, // Azul Powder ⭐⭐⭐
            { idx: 4,  fit: 3 }, // Lavanda Digital ⭐⭐⭐
            { idx: 13, fit: 3 }, // Blanco Hielo ⭐⭐⭐
            { idx: 12, fit: 2 }, // Vainilla ⭐⭐
            { idx: 5,  fit: 2 }, // Verde Salvia ⭐⭐
        ],
        aw25: [
            { idx: 6,  fit: 3 }, // Crema Marfil ⭐⭐⭐
            { idx: 5,  fit: 3 }, // Gris Pizarra ⭐⭐⭐
            { idx: 11, fit: 3 }, // Rosa Antiguo ⭐⭐⭐
            { idx: 12, fit: 2 }, // Champagne ⭐⭐
            { idx: 1,  fit: 2 }, // Azul Medianoche ⭐⭐
        ]
    },
    "Verano Verdadero": {
        ss25: [
            { idx: 3,  fit: 3 }, // Azul Powder ⭐⭐⭐
            { idx: 4,  fit: 3 }, // Lavanda Digital ⭐⭐⭐
            { idx: 7,  fit: 3 }, // Azul Cerúleo ⭐⭐⭐
            { idx: 5,  fit: 2 }, // Verde Salvia ⭐⭐
            { idx: 13, fit: 2 }, // Blanco Hielo ⭐⭐
        ],
        aw25: [
            { idx: 1,  fit: 3 }, // Azul Medianoche ⭐⭐⭐
            { idx: 5,  fit: 3 }, // Gris Pizarra ⭐⭐⭐
            { idx: 11, fit: 3 }, // Rosa Antiguo ⭐⭐⭐
            { idx: 7,  fit: 2 }, // Ciruela ⭐⭐
            { idx: 6,  fit: 2 }, // Crema Marfil ⭐⭐
        ]
    },
    "Verano Suave": {
        ss25: [
            { idx: 4,  fit: 3 }, // Lavanda Digital ⭐⭐⭐
            { idx: 5,  fit: 3 }, // Verde Salvia ⭐⭐⭐
            { idx: 3,  fit: 2 }, // Azul Powder ⭐⭐
            { idx: 12, fit: 2 }, // Vainilla ⭐⭐
            { idx: 7,  fit: 2 }, // Azul Cerúleo ⭐⭐
        ],
        aw25: [
            { idx: 5,  fit: 3 }, // Gris Pizarra ⭐⭐⭐
            { idx: 11, fit: 3 }, // Rosa Antiguo ⭐⭐⭐
            { idx: 6,  fit: 3 }, // Crema Marfil ⭐⭐⭐
            { idx: 7,  fit: 2 }, // Ciruela ⭐⭐
            { idx: 12, fit: 2 }, // Champagne ⭐⭐
        ]
    },
    "Otoño Suave": {
        ss25: [
            { idx: 5,  fit: 3 }, // Verde Salvia ⭐⭐⭐
            { idx: 0,  fit: 3 }, // Mantequilla ⭐⭐⭐
            { idx: 12, fit: 3 }, // Vainilla ⭐⭐⭐
            { idx: 1,  fit: 2 }, // Melocotón Fuzz ⭐⭐
            { idx: 8,  fit: 2 }, // Terracota ⭐⭐
        ],
        aw25: [
            { idx: 0,  fit: 3 }, // Mocha Mousse ⭐⭐⭐
            { idx: 4,  fit: 3 }, // Caramelo ⭐⭐⭐
            { idx: 6,  fit: 3 }, // Crema Marfil ⭐⭐⭐
            { idx: 12, fit: 3 }, // Champagne ⭐⭐⭐
            { idx: 9,  fit: 2 }, // Coñac ⭐⭐
        ]
    },
    "Otoño Verdadero": {
        ss25: [
            { idx: 8,  fit: 3 }, // Terracota ⭐⭐⭐
            { idx: 9,  fit: 3 }, // Canela ⭐⭐⭐
            { idx: 5,  fit: 3 }, // Verde Salvia ⭐⭐⭐
            { idx: 6,  fit: 2 }, // Verde Jade ⭐⭐
            { idx: 0,  fit: 2 }, // Mantequilla ⭐⭐
        ],
        aw25: [
            { idx: 0,  fit: 3 }, // Mocha Mousse ⭐⭐⭐
            { idx: 8,  fit: 3 }, // Óxido ⭐⭐⭐
            { idx: 4,  fit: 3 }, // Caramelo ⭐⭐⭐
            { idx: 9,  fit: 3 }, // Coñac ⭐⭐⭐
            { idx: 3,  fit: 2 }, // Verde Bosque ⭐⭐
        ]
    },
    "Otoño Profundo": {
        ss25: [
            { idx: 8,  fit: 3 }, // Terracota ⭐⭐⭐
            { idx: 9,  fit: 3 }, // Canela ⭐⭐⭐
            { idx: 6,  fit: 2 }, // Verde Jade ⭐⭐
            { idx: 5,  fit: 2 }, // Verde Salvia ⭐⭐
            { idx: 2,  fit: 2 }, // Coral Blush ⭐⭐
        ],
        aw25: [
            { idx: 8,  fit: 3 }, // Óxido ⭐⭐⭐
            { idx: 3,  fit: 3 }, // Verde Bosque ⭐⭐⭐
            { idx: 13, fit: 3 }, // Chocolate ⭐⭐⭐
            { idx: 9,  fit: 3 }, // Coñac ⭐⭐⭐
            { idx: 2,  fit: 2 }, // Borgoña ⭐⭐
        ]
    },
    "Invierno Profundo": {
        ss25: [
            { idx: 10, fit: 3 }, // Eléctrico ⭐⭐⭐
            { idx: 6,  fit: 3 }, // Verde Jade ⭐⭐⭐
            { idx: 11, fit: 3 }, // Fucsia Brillante ⭐⭐⭐
            { idx: 7,  fit: 2 }, // Azul Cerúleo ⭐⭐
            { idx: 4,  fit: 2 }, // Lavanda Digital ⭐⭐
        ],
        aw25: [
            { idx: 1,  fit: 3 }, // Azul Medianoche ⭐⭐⭐
            { idx: 2,  fit: 3 }, // Borgoña ⭐⭐⭐
            { idx: 3,  fit: 3 }, // Verde Bosque ⭐⭐⭐
            { idx: 7,  fit: 3 }, // Ciruela ⭐⭐⭐
            { idx: 10, fit: 3 }, // Azul Cobalto ⭐⭐⭐
        ]
    },
    "Invierno Verdadero": {
        ss25: [
            { idx: 10, fit: 3 }, // Eléctrico ⭐⭐⭐
            { idx: 13, fit: 3 }, // Blanco Hielo ⭐⭐⭐
            { idx: 11, fit: 3 }, // Fucsia Brillante ⭐⭐⭐
            { idx: 7,  fit: 2 }, // Azul Cerúleo ⭐⭐
            { idx: 4,  fit: 2 }, // Lavanda Digital ⭐⭐
        ],
        aw25: [
            { idx: 1,  fit: 3 }, // Azul Medianoche ⭐⭐⭐
            { idx: 10, fit: 3 }, // Azul Cobalto ⭐⭐⭐
            { idx: 2,  fit: 3 }, // Borgoña ⭐⭐⭐
            { idx: 7,  fit: 3 }, // Ciruela ⭐⭐⭐
            { idx: 5,  fit: 2 }, // Gris Pizarra ⭐⭐
        ]
    },
    "Invierno Brillante": {
        ss25: [
            { idx: 11, fit: 3 }, // Fucsia Brillante ⭐⭐⭐
            { idx: 10, fit: 3 }, // Eléctrico ⭐⭐⭐
            { idx: 13, fit: 3 }, // Blanco Hielo ⭐⭐⭐
            { idx: 7,  fit: 2 }, // Azul Cerúleo ⭐⭐
            { idx: 4,  fit: 2 }, // Lavanda Digital ⭐⭐
        ],
        aw25: [
            { idx: 10, fit: 3 }, // Azul Cobalto ⭐⭐⭐
            { idx: 2,  fit: 3 }, // Borgoña ⭐⭐⭐
            { idx: 7,  fit: 3 }, // Ciruela ⭐⭐⭐
            { idx: 11, fit: 3 }, // Fucsia con Brillante ⭐⭐⭐
            { idx: 1,  fit: 2 }, // Azul Medianoche ⭐⭐
        ]
    },
};

export const seasonData = {
    "Primavera Clara": {
        "palette": "./images/carousel/PrimaveraClara/paleta.webp",
        "patterns": ["Florales delicados", "Acuarelas", "Rayas finas"],
        "textures": ["Satinados", "Telas luminosas", "Seda ligera"]
    },
    "Primavera Verdadera": {
        "palette": "./images/carousel/PrimaveraVerdadera/paleta.webp",
        "patterns": ["Florales cálidos", "Acuarelas brillantes", "Lunares pequeños"],
        "textures": ["Algodón satinado", "Lanas finas", "Telas radiantes"]
    },
    "Primavera Brillante": {
        "palette": "./images/carousel/PrimaveraBrillante/paleta.webp",
        "patterns": ["Abstractos contrastantes", "Geométricos limpios", "Batik suave"],
        "textures": ["Telas con brillo", "Seda pesada", "Acabados pulidos"]
    },
    "Verano Claro": {
        "palette": "./images/carousel/VeranoClaro/paleta.webp",
        "patterns": ["Pequeños y orgánicos", "Flores etéreas", "Rayas suaves"],
        "textures": ["Algodón ligero", "Gasa", "Tejidos fluidos mate"]
    },
    "Verano Verdadero": {
        "palette": "./images/carousel/VeranoVerdadero/paleta.webp",
        "patterns": ["Paisley suave", "Motivos clásicos", "Cuadros pequeños"],
        "textures": ["Lino", "Lanas frescas", "Algodón peinado"]
    },
    "Verano Suave": {
        "palette": "./images/carousel/VeranoSuave/paleta.webp",
        "patterns": ["Difuminados", "Tie-dye suave", "Mármol"],
        "textures": ["Lana fría", "Terciopelo mate", "Tweed ligero"]
    },
    "Otoño Suave": {
        "palette": "./images/carousel/OtoñoSuave/paleta.webp",
        "patterns": ["Cachemira (Paisley)", "Motivos étnicos suaves", "Otoñales apagados"],
        "textures": ["Gamuza", "Pana fina", "Terciopelo"]
    },
    "Otoño Verdadero": {
        "palette": "./images/carousel/OtoñoVerdadero/paleta.webp",
        "patterns": ["Cuadros tierra", "Hojas", "Follaje"],
        "textures": ["Sarga", "Lana gruesa", "Cuero mate"]
    },
    "Otoño Profundo": {
        "palette": "./images/carousel/OtoñoProfundo/paleta.webp",
        "patterns": ["Cuadros amplios", "Tartán", "Densos oscuros"],
        "textures": ["Piel", "Lanas pesadas", "Brocado"]
    },
    "Invierno Profundo": {
        "palette": "./images/carousel/InviernoProfundo/paleta.webp",
        "patterns": ["Geométricos grandes", "Rayas de alto contraste", "Animal print"],
        "textures": ["Cuero liso", "Tweed grueso", "Seda densa"]
    },
    "Invierno Verdadero": {
        "palette": "./images/carousel/InviernoVerdadero/paleta.webp",
        "patterns": ["Color-blocking", "Minimalismo puro", "Rayas blanco y negro"],
        "textures": ["Acabados pulidos", "Telas rígidas", "Charol suave"]
    },
    "Invierno Brillante": {
        "palette": "./images/carousel/InviernoBrillante/paleta.webp",
        "patterns": ["Abstractos", "Alto contraste", "Pied de poule gigante"],
        "textures": ["Charol", "Superficies reflectantes", "Lúrex"]
    }
};

