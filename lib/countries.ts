const sanityImages = 'https://cdn.sanity.io/images/bw1seoll/production'

function clubPhoto(id: string, width: number, height: number, alt: string) {
    return {
        _id: `image-${id}-${width}x${height}-jpg`,
        url: `${sanityImages}/${id}-${width}x${height}.jpg?w=1800&fit=max&auto=format`,
        aspectRatio: width / height,
        alt,
    }
}

// Flag PNGs are from Flagpedia's Flagcdn. Keep their native proportions.
function flag(slug: string, name: string, height: number) {
    return { src: `/assets/flags/${slug}.png`, name, width: 160, height }
}

export const countries = [
    {
        slug: 'uk',
        country: 'United Kingdom',
        language: 'en-GB',
        languageName: 'English',
        flags: [flag('uk', 'United Kingdom', 80), flag('scotland', 'Scotland', 96)],
        openPhoto: 'Open photo',
        ogLocale: 'en_GB',
        title: 'From the UK to Orlando rugby',
        description: 'Find a rugby club in Orlando after moving from the UK. Meet the Central Florida Claymores and discover founder Jamie Moncur’s Scottish rugby roots.',
        intro: 'Missing your old rugby club after a move across the Atlantic? Come meet the Central Florida Claymores in Orlando.',
        storyTitle: 'From Edinburgh to the Claymores',
        story: [
            'Our founder, Jamie Moncur, played ten years of schoolboy rugby in Edinburgh, Scotland. He went on to coach in the Netherlands and the United States, then returned to coaching with Orlando Rugby in 2016. Two years later he founded the Claymores.',
            'If Saturday rugby was part of your life back home, you’ll feel at home here. Come to a session and meet the squad, or join us on the touchline. There’s a place for newcomers too, even if you’ve never played.',
        ],
        visitTitle: 'Come to a training session',
        visit: 'See how to get started and where the club trains. You can also come down on match day and meet us from the touchline.',
        join: 'Come to training',
        fixtures: 'See upcoming fixtures',
        gallery: 'Claymores on and off the pitch',
        hub: 'International club',
        hero: clubPhoto('e167e4e7932d116b7c5d0cc3dd942bf9c331300f', 5712, 4284, 'Claymores players in blue shirts celebrating together beneath the rugby posts'),
        photos: [
            clubPhoto('5617bc38b39a64fcd12f749f38ee64ed427faf8c', 1290, 834, 'Claymores players making a tackle in a rugby match'),
            clubPhoto('879bdbe27b4ffee9c27cb05ab27022a0c46696df', 2048, 1365, 'Claymores players walking across the pitch with a referee'),
            { _id: 'jamie-moncur', url: '/assets/coach.jpeg', aspectRatio: 1, alt: 'Claymores founder Jamie Moncur' },
        ],
    },
    {
        slug: 'brazil',
        country: 'Brasil',
        language: 'pt-BR',
        languageName: 'Português',
        flags: [flag('brazil', 'Brasil', 112)],
        openPhoto: 'Abrir foto',
        ogLocale: 'pt_BR',
        title: 'Seu clube de rugby em Orlando',
        description: 'Saiu do Brasil e quer jogar rugby em Orlando? Conheça os Central Florida Claymores, um clube que recebe jogadores do mundo todo.',
        intro: 'Veio do Brasil para a Flórida Central? Venha conhecer os Central Florida Claymores.',
        storyTitle: 'Um clube para chamar de seu',
        story: [
            'Nosso time reúne gente do mundo todo. Tem quem jogue desde criança e quem tenha pegado na bola pela primeira vez aqui na Flórida. Pode chegar falando português ou qualquer outro idioma. A gente se ajuda no treino, no jogo e fora de campo.',
            'Venha a um treino, torça com a gente ou fique para o encontro depois do jogo. Se você quer voltar a jogar ou conhecer gente nova pelo rugby, tem lugar para você nos Claymores.',
        ],
        visitTitle: 'Venha conhecer o time',
        visit: 'Veja como participar e onde treinamos. Você também pode aparecer no dia do jogo para torcer e conhecer a equipe.',
        join: 'Venha treinar',
        fixtures: 'Veja os próximos jogos',
        gallery: 'Claymores dentro e fora de campo',
        hub: 'Clube internacional',
        hero: clubPhoto('294086a68e37eb18266bdda9609ca213d1b14a79', 1292, 940, 'Jogadores dos Claymores de uniforme azul posando juntos'),
        photos: [
            clubPhoto('8daf9e1d2ad95941ff4de8ad4e85b36528565514', 3024, 4032, 'Os Claymores em um scrum durante um jogo de rugby'),
            clubPhoto('57ef6a2603bf79715a1d21f37757fc38a9c6024e', 1551, 1034, 'Jogadores dos Claymores reunidos antes da partida'),
            clubPhoto('2fcee478919f86c83c7f86d817bd52ca2d0023fd', 1024, 768, 'Jogadores dos Claymores reunidos no campo depois de um jogo'),
        ],
    },
    {
        slug: 'latam',
        country: 'Latinoamérica',
        language: 'es-419',
        languageName: 'Español',
        flags: [
            flag('mexico', 'México', 91),
            flag('argentina', 'Argentina', 100),
            flag('colombia', 'Colombia', 107),
            flag('ecuador', 'Ecuador', 107),
            flag('uruguay', 'Uruguay', 107),
            flag('chile', 'Chile', 107),
        ],
        openPhoto: 'Abrir foto',
        title: 'Juega rugby en Orlando',
        description: 'Conoce a los Central Florida Claymores, un club de rugby en Orlando para jugadores de toda Latinoamérica. Consulta el calendario y ven a entrenar.',
        intro: 'Si vienes de Latinoamérica y buscas dónde jugar rugby en Orlando, ven a conocer a los Claymores. Puedes llegar hablando español.',
        storyTitle: 'Tu primer entrenamiento con los Claymores',
        story: [
            'En el club hay jugadores de muchas partes del mundo. Puedes venir hablando español y con cualquier nivel de experiencia. Si nunca has jugado, te ayudamos a aprender lo básico. Si ya jugabas en tu país, sigue jugando con nosotros en la Florida Central.',
            'En la cancha nos apoyamos como equipo, y fuera de ella nos juntamos después de los partidos. Si prefieres conocernos antes de entrenar, consulta el calendario y acompáñanos en un partido en Orlando.',
        ],
        visitTitle: 'Ven a ver un partido',
        visit: 'Revisa el calendario para encontrar el próximo partido de local. Ahí verás la hora y la cancha.',
        join: 'Ven a entrenar',
        fixtures: 'Ver el calendario',
        gallery: 'Los Claymores en la cancha',
        hub: 'Club internacional',
        hero: clubPhoto('879bdbe27b4ffee9c27cb05ab27022a0c46696df', 2048, 1365, 'Jugadores de los Claymores con el árbitro en la cancha'),
        photos: [
            clubPhoto('8daf9e1d2ad95941ff4de8ad4e85b36528565514', 3024, 4032, 'Los Claymores disputan un scrum durante un partido'),
            clubPhoto('69827d630bb075ae244265f6548b39eb4285683f', 1551, 1034, 'Un jugador de los Claymores se prepara para recibir el balón'),
            clubPhoto('e167e4e7932d116b7c5d0cc3dd942bf9c331300f', 5712, 4284, 'Los Claymores celebran juntos bajo los postes de rugby'),
        ],
    },
    {
        slug: 'france',
        country: 'France',
        language: 'fr-FR',
        languageName: 'Français',
        flags: [flag('france', 'France', 107)],
        openPhoto: 'Ouvrir la photo',
        ogLocale: 'fr_FR',
        title: 'Jouer au rugby à Orlando',
        description: 'Vous venez de France et cherchez un club de rugby à Orlando ? Découvrez les Central Florida Claymores et venez à un entraînement.',
        intro: 'Envie de retrouver le rugby de club en Floride ? Les Central Florida Claymores vous accueillent à Orlando.',
        storyTitle: 'Retrouver le terrain après un déménagement',
        story: [
            'Si le rugby faisait partie de vos week-ends en France, venez retrouver le plaisir de jouer en équipe. Vous pouvez venir à un entraînement même si vous débutez ou si vous n’êtes pas encore à l’aise en anglais.',
            'Les Claymores réunissent des joueurs venus de plusieurs pays. Vous pouvez aussi commencer par assister à un match à domicile et venir discuter avec nous après le coup de sifflet final.',
        ],
        visitTitle: 'Rencontrer les Claymores',
        visit: 'Consultez le calendrier pour trouver le prochain match à domicile, son horaire et le terrain.',
        join: 'Venir à un entraînement',
        fixtures: 'Voir les prochains matchs',
        gallery: 'Les Claymores sur le terrain',
        hub: 'Club international',
        hero: clubPhoto('d708455abdf432fc8f3266d1fb310bc54cd95141', 2048, 1365, 'Joueurs des Claymores qui applaudissent en traversant le terrain'),
        photos: [
            clubPhoto('8daf9e1d2ad95941ff4de8ad4e85b36528565514', 3024, 4032, 'Une mêlée des Claymores pendant un match'),
            clubPhoto('5617bc38b39a64fcd12f749f38ee64ed427faf8c', 1290, 834, 'Les Claymores réalisent un plaquage en match'),
            clubPhoto('ab9dbc92269a58157620c62eceaceb7bd83eb3e4', 1600, 1200, 'Les Claymores se rassemblent sur le terrain'),
        ],
    },
    {
        slug: 'south-africa',
        country: 'South Africa',
        language: 'en-ZA',
        languageName: 'English',
        flags: [flag('south-africa', 'South Africa', 107)],
        openPhoto: 'Open photo',
        ogLocale: 'en_ZA',
        title: 'From South Africa to rugby in Orlando',
        description: 'Looking for a rugby club after moving from South Africa? Find your next team with the Central Florida Claymores in Orlando.',
        intro: 'If you’ve moved from South Africa and miss a Saturday on the touchline, come watch or play rugby with the Claymores in Orlando.',
        storyTitle: 'Find your place on match day',
        story: [
            'Whether you played at school, for a club, or mainly watched from the stands, you’re welcome at the Claymores. Tell us what you’ve played when you come to training and we’ll help you get involved.',
            'If you’d like to meet the team first, pick a home fixture and introduce yourself after the match. The post-match social is a good place to get to know the club and the people you’ll be training with.',
        ],
        visitTitle: 'Start with a home fixture',
        visit: 'Check the latest kick-off and venue on the fixture listing before heading to the pitch.',
        join: 'Come to training',
        fixtures: 'See upcoming fixtures',
        gallery: 'Match day with the Claymores',
        hub: 'International club',
        hero: clubPhoto('b1c6d3b404de44fcbbb4789cc209c383adab53c7', 2048, 1365, 'Claymores players in black shirts posing beneath the rugby posts'),
        photos: [
            clubPhoto('69827d630bb075ae244265f6548b39eb4285683f', 1551, 1034, 'A Claymores player preparing to catch the ball'),
            clubPhoto('879bdbe27b4ffee9c27cb05ab27022a0c46696df', 2048, 1365, 'Claymores players crossing the pitch with a referee'),
            clubPhoto('2fcee478919f86c83c7f86d817bd52ca2d0023fd', 1024, 768, 'Claymores players together after a match'),
        ],
    },
    {
        slug: 'new-zealand',
        country: 'New Zealand',
        language: 'en-NZ',
        languageName: 'English',
        flags: [flag('new-zealand', 'New Zealand', 80)],
        openPhoto: 'Open photo',
        ogLocale: 'en_NZ',
        title: 'Find your next rugby club in Orlando',
        description: 'From New Zealand to Central Florida, meet the Claymores and get back into club rugby in Orlando.',
        intro: 'Moved from Aotearoa New Zealand to Florida? Pull your boots back out and come meet the Claymores.',
        storyTitle: 'Bring your boots back out',
        story: [
            'You might have played through school, helped out at a local club, or taken a few seasons off. Training is an easy way to meet the squad and see where you fit into club rugby in Central Florida.',
            'Come along to a session and let us know your experience and what you’d like to play. If you’re new to the game, we’ll help you get started with players who’ve learned rugby in plenty of different places.',
        ],
        visitTitle: 'Plan your first training session',
        visit: 'Check where the club trains and what to bring. You can also see our next match if you’d rather watch first.',
        join: 'Come to training',
        fixtures: 'See upcoming matches',
        gallery: 'The Claymores in Orlando',
        hub: 'International club',
        hero: clubPhoto('ab9dbc92269a58157620c62eceaceb7bd83eb3e4', 1600, 1200, 'Claymores players in blue jerseys gathered in a huddle'),
        photos: [
            clubPhoto('5617bc38b39a64fcd12f749f38ee64ed427faf8c', 1290, 834, 'Claymores players tackling during a rugby match'),
            clubPhoto('57ef6a2603bf79715a1d21f37757fc38a9c6024e', 1551, 1034, 'Claymores teammates gathering before a match'),
            clubPhoto('e167e4e7932d116b7c5d0cc3dd942bf9c331300f', 5712, 4284, 'Claymores players celebrating together beneath the rugby posts'),
        ],
    },
]

export const internationalClubPhoto = clubPhoto(
    'ab9dbc92269a58157620c62eceaceb7bd83eb3e4', 1600, 1200,
    'Central Florida Claymores players in blue jerseys gathered in a huddle on the pitch',
)
import type { Labels } from 'yet-another-react-lightbox'


export const countryPhotoLabels: Partial<Record<string, Labels>> = {
    'es-419': {
        Close: 'Cerrar',
        Previous: 'Foto anterior',
        Next: 'Siguiente foto',
        Lightbox: 'Visor de fotos',
        'Photo gallery': 'Galería de fotos',
    },
    'fr-FR': {
        Close: 'Fermer',
        Previous: 'Photo précédente',
        Next: 'Photo suivante',
        Lightbox: 'Visionneuse de photos',
        'Photo gallery': 'Galerie de photos',
    },
    'pt-BR': {
        Close: 'Fechar',
        Previous: 'Foto anterior',
        Next: 'Próxima foto',
        Lightbox: 'Visualizador de fotos',
        'Photo gallery': 'Galeria de fotos',
    },
}

/**
 * hreflang alternates for the international pages: each country page under its
 * language, and the English hub as x-default. Google reads hreflang regions as
 * ISO 3166 country codes only, so "es-419" (Latin America) is listed as "es".
 */
export function internationalAlternates(): Record<string, string> {
    const hreflang = (language: string) => (/^[a-z]{2}-\d{3}$/i.test(language) ? language.slice(0, 2) : language)
    return {
        ...Object.fromEntries(countries.map(({ slug, language }) => [hreflang(language), `/claymores/${slug}`])),
        'x-default': '/claymores',
    }
}
