const sanityImages = 'https://cdn.sanity.io/images/bw1seoll/production'

function clubPhoto(id: string, width: number, height: number, alt: string) {
    return {
        _id: `image-${id}-${width}x${height}.jpg?w=1800&fit=max&auto=format`,
        url: `${sanityImages}/${id}-${width}x${height}.jpg?w=1800&fit=max&auto=format`,
        aspectRatio: width / height,
        alt,
    }
}

export const countries = [
    {
        slug: 'scotland',
        country: 'Scotland',
        language: 'en',
        ogLocale: 'en_GB',
        title: 'Find your rugby home in Orlando',
        description: 'From Scotland to Central Florida, find a rugby club to call home with the Claymores. New and experienced players are welcome.',
        intro: 'Moved from Scotland and missing club rugby? Come meet the Central Florida Claymores.',
        storyTitle: 'A club you can call home',
        story: [
            'Our players come from all over the world. Some grew up with rugby, others first picked up a ball in Florida. Whatever language you speak, you’ll find teammates who’ll help you settle in and make you feel part of the club.',
            'Come to training, join us on the touchline, or stay for the post-match social. Whether you’re looking to play again or just meet people through rugby, there’s a place for you with the Claymores.',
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
            clubPhoto('2fcee478919f86c83c7f86d817bd52ca2d0023fd', 1024, 768, 'Claymores players posing together after a match'),
        ],
    },
    {
        slug: 'brazil',
        country: 'Brasil',
        language: 'pt-BR',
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
]
