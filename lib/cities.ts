// Local SEO landing pages — one per nearby city in `areaServed` (lib/schema.ts).
// Each one targets long-tail "rugby in [city]" / "rugby club near [city]" queries.
// Add a new city here + it will appear in the sitemap automatically.

export interface City {
    slug: string
    name: string // "Kissimmee"
    mapOrigin: string
    intro: string // 1–2 sentence intro
}

export const CITIES: City[] = [
    // Original four
    {
        slug: 'kissimmee',
        name: 'Kissimmee',
        mapOrigin: 'Kissimmee, FL',
        intro:
            "Play club rugby with the Central Florida Claymores RFC. If you're coming from Kissimmee or elsewhere in Osceola County, use the practice details below to plan your trip to training.",
    },
    {
        slug: 'winter-park',
        name: 'Winter Park',
        mapOrigin: 'Winter Park, FL',
        intro:
            "The Central Florida Claymores RFC welcome Winter Park players to training. If you're new to rugby, come along to learn the game and meet the team.",
    },
    {
        slug: 'lake-mary',
        name: 'Lake Mary',
        mapOrigin: 'Lake Mary, FL',
        intro:
            "Looking for senior club rugby near Lake Mary? The Central Florida Claymores RFC welcome players from Seminole County, from beginners to returning players.",
    },
    {
        slug: 'clermont',
        name: 'Clermont',
        mapOrigin: 'Clermont, FL',
        intro:
            "If you're based in Clermont or elsewhere in Lake County, you're welcome at Central Florida Claymores RFC training. Check the current venue before making the trip.",
    },

    // West Orange County
    {
        slug: 'ocoee',
        name: 'Ocoee',
        mapOrigin: 'Ocoee, FL',
        intro:
            "If you're looking for club rugby near Ocoee, you're welcome at Central Florida Claymores RFC practice. Use the directions below to reach the current practice ground from west Orange County.",
    },
    {
        slug: 'apopka',
        name: 'Apopka',
        mapOrigin: 'Apopka, FL',
        intro:
            "If you're in Apopka and looking for a team, come meet the Central Florida Claymores RFC at practice. You can join in whether you've played before or are new to rugby.",
    },
    {
        slug: 'winter-garden',
        name: 'Winter Garden',
        mapOrigin: 'Winter Garden, FL',
        intro:
            "The Central Florida Claymores RFC welcome players from Winter Garden and across west Orange County. See the current practice address and get directions before your first visit.",
    },
    {
        slug: 'windermere',
        name: 'Windermere',
        mapOrigin: 'Windermere, FL',
        intro:
            "Looking to play rugby near Windermere? The Central Florida Claymores RFC welcome newcomers and experienced players at club practice.",
    },

    // Seminole County (north corridor)
    {
        slug: 'maitland',
        name: 'Maitland',
        mapOrigin: 'Maitland, FL',
        intro:
            "The Central Florida Claymores RFC welcome players coming from Maitland. Check the practice schedule below and get in touch if you'd like to meet someone from the team before your first session.",
    },
    {
        slug: 'altamonte-springs',
        name: 'Altamonte Springs',
        mapOrigin: 'Altamonte Springs, FL',
        intro:
            "If you're in Altamonte Springs and want to try rugby, the Central Florida Claymores RFC welcome beginners at practice. Returning players are welcome too.",
    },
    {
        slug: 'sanford',
        name: 'Sanford',
        mapOrigin: 'Sanford, FL',
        intro:
            "If you're coming from Sanford to train with the Central Florida Claymores RFC, check the practice schedule and directions before setting out. New players are welcome throughout the season.",
    },

    // East Orlando / UCF corridor (recruiting hub)
    {
        slug: 'oviedo',
        name: 'Oviedo',
        mapOrigin: 'Oviedo, FL',
        intro:
            "The Central Florida Claymores RFC welcome players from Oviedo and nearby communities who want to try or return to club rugby. Find the current training venue below.",
    },
    {
        slug: 'east-orlando',
        name: 'East Orlando',
        mapOrigin: 'University of Central Florida, Orlando, FL',
        intro:
            "Live in East Orlando or near UCF? The Central Florida Claymores RFC welcome players looking for senior club rugby, including players returning to the sport after college.",
    },

    // South / Southwest Orlando
    {
        slug: 'dr-phillips',
        name: 'Dr. Phillips',
        mapOrigin: 'Dr. Phillips, FL',
        intro:
            "If you're based near Sand Lake Road or elsewhere in Dr. Phillips, you can join Central Florida Claymores RFC training. Check the current address and time before heading to your first session.",
    },
    {
        slug: 'lake-nona',
        name: 'Lake Nona',
        mapOrigin: 'Lake Nona, FL',
        intro:
            "The Central Florida Claymores RFC welcome players coming from Lake Nona and southeast Orlando. Get directions to the club's current training ground before you head out.",
    },
    {
        slug: 'st-cloud',
        name: 'St. Cloud',
        mapOrigin: 'St. Cloud, FL',
        intro:
            "If you're looking for club rugby near St. Cloud, come train with the Central Florida Claymores RFC. Check the weekly fixtures and any schedule changes before leaving Osceola County.",
    },

    // East Orlando — additional coverage beyond the broader "East Orlando" page
    {
        slug: 'waterford-lakes',
        name: 'Waterford Lakes',
        mapOrigin: 'Waterford Lakes, FL',
        intro:
            "Looking for senior club rugby near Waterford Lakes? Check the Central Florida Claymores RFC practice details and get directions from East Orlando.",
    },
    {
        slug: 'avalon-park',
        name: 'Avalon Park',
        mapOrigin: 'Avalon Park, FL',
        intro:
            "If you're coming from Avalon Park, you're welcome to join Central Florida Claymores RFC practice. Reach out ahead of your first visit if you have questions about getting started.",
    },
    {
        slug: 'bithlo',
        name: 'Bithlo',
        mapOrigin: 'Bithlo, FL',
        intro:
            "If you're based in Bithlo or eastern Orange County, come meet the Central Florida Claymores RFC at practice. Check the time and route before making the trip.",
    },

    // Seminole County — east/central coverage
    {
        slug: 'casselberry',
        name: 'Casselberry',
        mapOrigin: 'Casselberry, FL',
        intro:
            "The Central Florida Claymores RFC welcome Casselberry players to club practice. Beginners can come to learn the basics, and experienced players can get back on the pitch.",
    },
    {
        slug: 'winter-springs',
        name: 'Winter Springs',
        mapOrigin: 'Winter Springs, FL',
        intro:
            "If you're looking to play rugby near Winter Springs, join the Central Florida Claymores RFC for a practice. Check the schedule and directions below before you go.",
    },
    {
        slug: 'longwood',
        name: 'Longwood',
        mapOrigin: 'Longwood, FL',
        intro:
            "Longwood players looking for senior club rugby are welcome to train with the Central Florida Claymores RFC. Bring athletic clothes and cleats if you have them.",
    },

    // West Orange + Lake County — additional coverage
    {
        slug: 'horizon-west',
        name: 'Horizon West',
        mapOrigin: 'Horizon West, FL',
        intro:
            "If you're based in Horizon West, the Central Florida Claymores RFC welcome you to club practice. Use the directions below to plan the trip from west Orange County.",
    },
    {
        slug: 'minneola',
        name: 'Minneola',
        mapOrigin: 'Minneola, FL',
        intro:
            "Looking for a rugby club near Minneola? Train with the Central Florida Claymores RFC and check where practice is being held before you drive in from Lake County.",
    },
]

export function getCity(slug: string): City | undefined {
    return CITIES.find((c) => c.slug === slug)
}
