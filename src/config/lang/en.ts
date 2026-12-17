import type { Strings } from '../strings';

// Английские тексты. Набор ключей — как в ru.ts (проверяет TypeScript).
const plural = (n: number, one: string, many: string): string => (n === 1 ? one : many);

export const en: Strings = {
    heroName: 'Pawkins',
    title: 'Save Pawkins!',
    loading: 'Loading…',
    crash: {
        title: 'Oops, the game froze',
        text: 'Your levels and stars are saved.',
        button: 'Restart'
    },
    play: 'Play',
    world: {
        water: 'Water',
        lava: 'Lava',
        sand: 'Desert',
        snow: 'Frost',
        vines: 'Jungle',
        air: 'Space'
    },
    level: (n: number) => `Level ${n}`,
    map: {
        chapter: (n: number) => `Chapter ${n}`,
        start: 'Start',
        moreTitle: 'More chapters ahead',
        moreHint: 'beat levels and the map grows',
        playSub: (n: number, outfit: string) => `Level ${n} · ${outfit}`,
        locked: (n: number) => `Level ${n} is still locked`
    },
    mode: {
        calm: { name: 'Calm', hint: 'Danger grows slowly' },
        normal: { name: 'Normal', hint: 'Time to think, but stay sharp' },
        brave: { name: 'Brave', hint: 'Danger is in a hurry: fast paws only!' }
    },
    tabs: {
        shop: 'Shop',
        hero: 'Hero',
        world: 'World',
        talents: 'Talents',
        social: 'Friends'
    },
    needStars: (n: number) => `Not enough stars: ${n} more needed`,
    talents: {
        helper: 'Helper',
        helperSub: 'A new one in every world, all equally helpful',
        name: {
            long: 'Helps longer',
            often: 'More bonuses',
            paw: 'Faster charge',
            warm: 'Head start',
            slow: 'Slower danger',
            rain: 'Rainbow power'
        },
        value: {
            long: (v: number) => `${v} s`,
            often: (v: number) => `every ${v} s`,
            paw: (v: number) => `${v} pts`,
            warm: (v: number) => `${v}%`,
            slow: (v: number) => (v > 0 ? `−${v}%` : '0%'),
            rain: (v: number) => (v > 0 ? `+${v}%` : '0%')
        },
        about: {
            long: 'How long the helper holds danger back',
            often: 'How often bonuses drop in',
            paw: 'Points needed for lightning',
            warm: 'Your charge when a level starts',
            slow: 'How much slower danger grows',
            rain: 'Charge you get from a rainbow tile'
        },
        done: 'Done',
        chanceLocked: (n: number) => `Second chance: from level ${n}`,
        chanceOpen: 'Second chance is on',
        chanceText: 'Saves you once per level, just in time'
    },
    hero: {
        wearTab: 'Hero',
        houseTab: 'House',
        slot: { hat: 'Hat', suit: 'Suit', back: 'Back', hand: 'Paw' },
        slotShort: { hat: 'Start', suit: 'Tiles', back: 'Leak', hand: 'Thinking' },
        value: {
            hat: (v: number) => `−${v}%`,
            suit: (v: number) => `+${v}%`,
            back: (v: number) => `−${v}%`,
            hand: (v: number) => `−${v} s`
        },
        about: {
            hat: (v: number) => `Levels start with ${v}% less danger`,
            suit: (v: number) => `Goal tiles push danger back ${v}% harder`,
            back: (v: number) => `Leaks add ${v}% less danger`,
            hand: (v: number) => `Danger slows ${v} s sooner while you think`
        },
        item: {
            tricorn: 'Tricorn', cowboy: 'Cowboy hat', helmet: 'Helmet', wizard: 'Wizard hat',
            sailor: 'Sailor shirt', tuxedo: 'Tuxedo', ski: 'Ski suit', hero: 'Hero suit',
            cape: 'Cape', board: 'Board', tanks: 'Air tanks', jetpack: 'Jetpack',
            compass: 'Compass', net: 'Bug net', rod: 'Fishing rod', stick: 'Hockey stick'
        },
        empty: 'empty',
        worn: 'Wearing',
        owned: 'Owned',
        pick: 'Pick an item below',
        undressed: 'For now he wears each level’s outfit',
        pickButton: 'Pick an item',
        putOn: 'Wear',
        takeOff: 'Take off',
        buy: 'Buy',
        boughtWear: (name: string) => `${name}: bought and on`,
        furniture: { rug: 'Rug', lights: 'Lights', shelf: 'Shelf', armchair: 'Armchair', lamp: 'Lamp', palm: 'Palm' },
        placed: (name: string) => `${name} in place!`,
        cosy: (n: number, total: number) => `Cosiness ${n} of ${total}`,
        cosyNext: (left: number, bonus: number) => `${left} more for +${bonus} ${plural(bonus, 'star', 'stars')} per new level`,
        cosyFull: 'House complete: +2 stars per new level'
    },
    shop: {
        shelf: { seals: 'Map stamps', tiles: 'Tile style', toys: 'Map toys' },
        name: {
            mint: 'Mint stamp', blueberry: 'Blueberry stamp', raspberry: 'Raspberry stamp',
            jelly: 'Jelly', marmalade: 'Gummy', plush: 'Plush',
            snowman: 'Snowman', rocket: 'Rocket', lighthouse: 'Lighthouse'
        },
        owned: 'Owned',
        inUse: 'In use',
        take: (name: string) => `Use: ${name.toLowerCase()}`,
        chosen: (name: string) => `Chosen: ${name.toLowerCase()}`,
        placeToy: 'Put on the map',
        removeToy: 'Take off the map',
        bought: (name: string) => `Bought: ${name.toLowerCase()}`
    },
    social: {
        challenge: 'Challenge a friend',
        inviteTitle: 'A friend challenged you!',
        who: 'Who can save Pawkins more calmly?',
        you: 'You',
        friend: 'Friend',
        yourTurn: 'Your turn',
        friendWaits: 'Friend hasn’t played yet',
        send: (n: number) => `Send level ${n}`,
        sendLocked: 'Send a challenge',
        firstWin: 'Beat the first level first',
        accept: (n: number) => `Accept: level ${n}`,
        message: (level: number, stars: number) => `Save Pawkins! Level ${level}, I got ${stars} of 3 stars. What about you?`,
        postcards: 'Postcards',
        postcard: { fine: 'I’m fine!', help: 'Save me!', hug: 'Hugs!' },
        sent: { shared: 'Sent!', copied: 'Link copied: paste it to a friend', saved: 'Postcard saved', failed: 'Couldn’t send it' }
    },
    secondChance: 'Second chance!',
    houseBonus: (n: number) => `house +${n}`,
    challengeNote: (mine: number, friend: number): string => (mine > friend ? 'Calmer than your friend!' : mine === friend ? 'A tie with your friend!' : 'Your friend was calmer!'),
    tour: {
        badge: 'New',
        skip: 'Skip',
        ok: 'Got it',
        play: 'Let’s play!',
        start: { title: 'Hi, I’m Pawkins!', body: 'I’m always in trouble. Tap “Play” and save me!' },
        swap: { title: 'Save me!', body: 'Follow the paw, slide the tile and make three in a row.' },
        gauge: { title: 'Phew, that’s better!', body: 'Keep the gauge below the red line.' },
        goal: { title: 'These tiles save me', body: 'Stars go out when I’m scared for too long.' },
        paw: { title: 'The paw is charged!', body: 'Tap it. Danger will wait.' },
        mode: { title: 'Was that scary?', body: 'Pick “Calm” and danger slows down.' },
        heroTab: { title: 'I have a wardrobe!', body: 'Take a look, there’s a gift for you.' },
        heroHat: { title: 'This hat is yours', body: 'Clothes aren’t just pretty: they help in levels.' },
        heroWear: { title: 'Does it suit me?', body: 'With it, levels start a bit calmer.' },
        talentsTab: { title: 'You have enough stars!', body: 'Come on, I’ll show you how to spend them.' },
        talentsBuy: { title: 'This one’s handy', body: 'The paw will charge faster. Forever!' },
        talentsDone: { title: 'Done!', body: 'From here, pick whatever you like.' },
        talentsLook: { title: 'Here are my talents', body: 'Buy them once with stars and they always help.' },
        shopTab: { title: 'The shop is open!', body: 'Everything there is just for looks.' },
        shopLook: { title: 'How about plush?', body: 'It won’t make levels easier, but it’s pretty.' },
        socialTab: { title: 'More fun together!', body: 'I’ll show you how to invite a friend.' },
        socialLook: { title: 'Send a friend a level', body: 'See who scares me less.' }
    },
    outfit: {
        custom: 'Own outfit',
        diver: 'Diver',
        pirate: 'Pirate',
        astronaut: 'Astronaut',
        agent: 'Agent',
        superhero: 'Superhero',
        firefighter: 'Firefighter',
        wizard: 'Wizard',
        detective: 'Detective',
        rockstar: 'Rock star',
        ninja: 'Ninja',
        explorer: 'Explorer',
        cowboy: 'Cowboy',
        racer: 'Racer',
        sandboarder: 'Sandboarder',
        tourist: 'Tourist',
        skier: 'Skier',
        polar: 'Polar explorer',
        hockey: 'Hockey player',
        snowman: 'Snowman',
        fisher: 'Fisher',
        ranger: 'Ranger',
        botanist: 'Botanist',
        pilot: 'Pilot',
        scout: 'Scout',
        bugcatcher: 'Bug catcher',
        cadet: 'Star cadet',
        alien: 'Alien',
        robot: 'Robot',
        captain: 'Captain',
        mechanic: 'Mechanic'
    },
    percent: (n: number) => `${n}%`,
    threat: {
        water: 'Water is rising!',
        lava: 'Lava is rising!',
        sand: 'Sand is pouring in!',
        snow: 'Avalanche!',
        vines: 'Vines are growing!',
        air: 'Air is running out!',
        fire: 'Fire is spreading!',
        freeze: 'Cold is closing in!',
        crush: 'Walls are closing in!'
    },
    threatName: {
        water: 'water',
        lava: 'lava',
        sand: 'sand',
        snow: 'avalanche',
        vines: 'vines',
        air: 'air',
        fire: 'fire',
        freeze: 'frost',
        crush: 'press'
    },
    shuffle: 'No moves left: shuffling',
    speech: {
        panic: 'Uh-oh!',
        phew: 'Phew!'
    },
    goalLead: 'To save Pawkins,',
    goalCollect: 'collect',
    goalTap: 'Tap to start!',
    super: {
        ready: 'TAP!',
        cancel: 'CANCEL',
        tip: 'Pick a colour: lightning clears\nall tiles like it',
        title: 'SUPER MOVE!',
        noColor: 'Bombs have no colour: pick a tile',
        burst: 'PAW IS\nREADY!',
        burstNote: 'clears all tiles of one colour',
        burstStay: 'TAP\nTHE PAW!'
    },
    surprise: {
        tip: {
            helper: 'Match it and a helper comes!',
            rainbow: 'Matches any colour!',
            leak: 'A leak! Match it quickly',
            sticky: 'It’s stuck! Match a row nearby',
            bully: 'A rascal! It swaps places'
        },
        name: {
            helper: {
                water: 'Catch the sub!',
                lava: 'Catch the puppy!',
                sand: 'Catch the vacuum!',
                snow: 'Catch the igloo!',
                vines: 'Catch the chopper!',
                air: 'Catch the alien!'
            },
            rainbow: 'Rainbow!',
            leak: 'Leak!',
            sticky: 'Sticky!',
            bully: 'Rascal!'
        },
        leak: (n: number) => `danger +${n}%`,
        leakCaught: 'just in time!',
        sticky: 'stuck!',
        stickyFree: 'unstuck!',
        bully: 'hee-hee!',
        bullyCaught: 'gotcha!',
        come: {
            water: { name: 'SUBMARINE!', does: 'water stops rising' },
            lava: { name: 'PUPPY!', does: 'lava stops creeping' },
            sand: { name: 'VACUUM!', does: 'sand stops pouring' },
            snow: { name: 'IGLOO!', does: 'snow stops piling up' },
            vines: { name: 'CHOPPER!', does: 'holds you over the river' },
            air: { name: 'ALIEN!', does: 'air stops leaking' }
        },
        comeFor: (what: string, sec: number) => `${what} for ${sec} seconds`,
        sec: 'sec',
        helper: {
            water: 'blub-blub!',
            lava: 'pshhh!',
            sand: 'vrrrr!',
            snow: 'mmm, cocoa…',
            vines: 'got you!',
            air: 'snip!'
        }
    },
    hazard: {
        tip: {
            wave: 'Water! Tiles under it won’t move. Match at its edge to push it back',
            lava: 'Lava! Touch a tile in it and you get burned: danger +1%',
            sand: 'A snake buried this column! It won’t move, but it still matches',
            ice: 'Ice! The tile is frozen. Match a row nearby to break it',
            fall: 'Waterfall! The column flows down. Grab your tiles before they wash away!',
            hole: 'A hole! It sucks tiles in. Match a row nearby to tape it up'
        },
        blocked: {
            wave: 'underwater!',
            lava: '',
            sand: 'buried!',
            ice: 'frozen!',
            fall: '',
            hole: 'it’s a hole!'
        },
        beaten: { wave: 'splash!', lava: 'PSHH!', sand: '', ice: 'crack!', fall: '', hole: 'taped!' },
        take: { wave: '', lava: '', sand: '', ice: '', fall: 'washed away!', hole: 'sucked in!' },
        burn: (n: number) => `ouch! +${n}%`
    },
    paused: 'Paused',
    resume: 'Resume',
    restart: 'Restart',
    menu: 'Menu',
    next: 'Next',
    retry: 'Try again',
    won: 'Pawkins is safe!',
    stampRing: (n: number) => `SAVED • LEVEL ${n} • `,
    closeCall: 'Close call!',
    lost: 'Too late…',
    lostThreat: 'Danger reached Pawkins',
    lostComic: {
        water: 'The ring went flat: Pawkins got soaked!',
        lava: 'Pawkins got a bit smoky!',
        sand: 'The temple buried Pawkins in sand!',
        snow: 'The fire went out: Pawkins is in a snowdrift!',
        vines: 'The vine snapped: splash!',
        air: 'Out of tape: there’s a draught!'
    },
    resultWorld: {
        water: { win: 'Safe by the island!', winSub: 'The shark left with nothing', lose: 'The ring went flat!', loseSub: 'Blub-blub… once more?' },
        lava: { win: 'Lava cooled down!', winSub: 'One bucket of water did it', lose: 'A bit smoky!', loseSub: 'Cough-cough… once more?' },
        sand: { win: 'Dug out!', winSub: 'The temple couldn’t keep him', lose: 'Buried!', loseSub: 'Sand in my ears… once more?' },
        snow: { win: 'Warm and cosy!', winSub: 'The blizzard is over, the fire is on', lose: 'Frozen!', loseSub: 'Brrr… once more?' },
        vines: { win: 'Made it across!', winSub: 'The gorge is behind, the flag is ours', lose: 'Splash!', loseSub: 'The vine snapped… once more?' },
        air: { win: 'Window taped up!', winSub: 'A rocket full of air', lose: 'Out of tape!', loseSub: 'Mmm!.. once more?' }
    },
    starsNote: { 3: 'Hardly scared at all!', 2: 'That was a bit scary!', 1: 'Only just made it!' },
    scene: {
        fire: 'whoosh!',
        cold: 'brrr…',
        swing: 'whee!',
        splash: 'splash!',
        scream: 'aaaah!',
        tape: 'rrrip-SLAP!',
        airGauge: 'AIR',
        hiss: 'psss',
        pump: 'puff-puff!',
        dig: 'swish!',
        steam: 'PSHH!'
    },
    consent: {
        title: 'Help make the game better?',
        text: 'If you allow it, the game will send statistics: levels, moves, errors, device type and a random number. No name or email. They are stored by PostHog in the European Union.',
        note: 'You can change your mind any time: tap the gear on the map. If you’re under 16, ask a grown-up.',
        yes: 'Allow',
        no: 'Don’t allow'
    },
    about: {
        title: 'Settings',
        toggles: { sfx: 'Sound', music: 'Music', vibration: 'Vibration', effects: 'Shake and flashes' },
        togglesShort: { sfx: 'Sound', music: 'Music', vibration: 'Vibration', effects: 'Shake' },
        language: 'Language',
        stats: 'Game statistics',
        statsOn: 'Being sent. No name or email.',
        statsOff: 'Not being sent.',
        statsStopped: 'No longer being sent. To delete what was already sent, write to us with this number.',
        number: 'Statistics number',
        copy: 'Copy',
        copied: 'Copied',
        policy: 'Privacy Policy',
        policyShort: 'Privacy',
        terms: 'Terms',
        contact: 'Contact us',
        close: 'Done'
    }
};
