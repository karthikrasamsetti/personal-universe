import fs from "node:fs";
import path from "node:path";
import { count, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  interestVaults,
  timelineEvents,
  journeyEntries,
  notesPosts,
  userPreferences,
  dailyHabits,
  watchlistItems,
  countdownEvents,
  localSpots,
} from "@/db/schema";

type SeedVault = {
  id: string;
  slug: string;
  name: string;
  category: string;
  entityType: string;
  tagline: string;
  summary: string;
  imageUrl: string;
  coverUrl: string;
  nivritiStatus: string;
  nivritiNotes: string;
  newsQuery: string;
  sortOrder: number;
  metadata: {
    roleOrPosition?: string;
    origin?: string;
    keyStats: Array<{ label: string; value: string }>;
    tags: string[];
    watchlist?: string[];
  };
  timeline: Array<{
    eraOrYear: string;
    title: string;
    description: string;
    milestoneType: string;
  }>;
};

export const INITIAL_VAULTS: SeedVault[] = [
  {
    id: "vault-rohit-sharma",
    slug: "rohit-sharma",
    name: "Rohit Sharma",
    category: "cricket",
    entityType: "player",
    tagline: "The Hitman — Effortless Timing, White-Ball Giant & World Champion Captain",
    summary:
      "Rohit Gurunath Sharma transformed modern limited-overs batting after moving to the opening slot in 2013, holding the record for the highest individual ODI score (264) and leading India to consecutive ICC white-ball triumphs.",
    imageUrl: "/images/vaults/rohit-sharma.jpg",
    coverUrl: "/images/vaults/rohit-sharma.jpg",
    nivritiStatus: "Active ODI/Test Leader · T20I Retired (2024)",
    nivritiNotes:
      "Completed his T20I journey at the highest peak—lifting the 2024 ICC T20 World Cup in Barbados as undefeated captain before announcing T20I retirement (Nivriti) while continuing to anchor India in ODIs and Tests.",
    newsQuery: "Rohit Sharma cricket India",
    sortOrder: 1,
    metadata: {
      roleOrPosition: "Opening Batter & Captain",
      origin: "Mumbai, India",
      keyStats: [
        { label: "Highest ODI Score", value: "264*" },
        { label: "ODI Double Tons", value: "3" },
        { label: "IPL Titles (Capt)", value: "5" },
        { label: "ICC Trophies (Capt)", value: "2024 T20 WC, 2025 CT" },
      ],
      tags: ["Cricket", "Team India", "Mumbai Indians", "Captain"],
      watchlist: [
        "[x] 264 ODI World Record Knock (Eden Gardens)",
        "[x] 2024 T20 World Cup Captaincy Triumph",
        "[x] 2025 Champions Trophy Title Victory",
        "[ ] Track Upcoming ODI Milestones & Legacy Records",
      ],
    },
    timeline: [
      {
        eraOrYear: "2007",
        title: "International Debut & First T20 World Cup",
        description:
          "Made his ODI debut against Ireland and played a clutch unbeaten 50 vs South Africa plus cameo in the 2007 T20 World Cup final.",
        milestoneType: "debut",
      },
      {
        eraOrYear: "2013",
        title: "Opening Promotion & First ODI Double Century",
        description:
          "MS Dhoni promoted Rohit to open in the 2013 Champions Trophy; scored 209 against Australia later that year, launching the Hitman era.",
        milestoneType: "era",
      },
      {
        eraOrYear: "2014",
        title: "Immortal 264 at Eden Gardens",
        description:
          "Smashed 264 off 173 balls against Sri Lanka—still the highest individual score in ODI cricket history.",
        milestoneType: "record",
      },
      {
        eraOrYear: "2019",
        title: "Five Centuries in One World Cup",
        description:
          "Scored a record 5 hundreds in the 2019 ICC Cricket World Cup, finishing as the tournament's top run-scorer.",
        milestoneType: "record",
      },
      {
        eraOrYear: "2024",
        title: "T20 World Cup Glory & T20I Nivriti",
        description:
          "Captained India to an unbeaten 2024 T20 World Cup title and retired from T20 internationals on top.",
        milestoneType: "nivriti",
      },
    ],
  },
  {
    id: "vault-sachin-tendulkar",
    slug: "sachin-tendulkar",
    name: "Sachin Tendulkar",
    category: "cricket",
    entityType: "player",
    tagline: "Master Blaster — 100 International Centuries & The Soul of Indian Cricket",
    summary:
      "Sachin Ramesh Tendulkar carried a billion hopes across 24 years of international cricket, setting benchmarks in Tests and ODIs that defined an entire generation of fans.",
    imageUrl: "/images/vaults/sachin-tendulkar.jpg",
    coverUrl: "/images/vaults/sachin-tendulkar.jpg",
    nivritiStatus: "Retired Legend (Nov 2013) · Eternal Icon",
    nivritiNotes:
      "Retired from all forms of international cricket on 16 November 2013 at Wankhede Stadium after his 200th Test match, receiving the Bharat Ratna and leaving an unmatched statistical & cultural legacy.",
    newsQuery: "Sachin Tendulkar cricket",
    sortOrder: 2,
    metadata: {
      roleOrPosition: "Top-Order Batter",
      origin: "Mumbai, India",
      keyStats: [
        { label: "Intl Centuries", value: "100" },
        { label: "Test Matches", value: "200" },
        { label: "Intl Runs", value: "34,357" },
        { label: "World Cup", value: "2011 Champion" },
      ],
      tags: ["Cricket", "Legend", "100 Centuries", "2011 WC"],
      watchlist: [
        "[x] Desert Storm Sharjah 1998",
        "[x] First ODI Double Century 200* (2010)",
        "[x] 2011 Cricket World Cup Triumph at Wankhede",
        "[x] 100th International Century & Bharat Ratna",
      ],
    },
    timeline: [
      {
        eraOrYear: "1989",
        title: "Test Debut at Age 16",
        description:
          "Stepped onto international pitches in Karachi at just 16 years old, announcing an extraordinary 24-year career.",
        milestoneType: "debut",
      },
      {
        eraOrYear: "1998",
        title: "Desert Storm in Sharjah",
        description:
          "Back-to-back iconic centuries against Australia in Sharjah during a sandstorm, cementing his aura worldwide.",
        milestoneType: "era",
      },
      {
        eraOrYear: "2010",
        title: "First Men's ODI Double Century (200*)",
        description:
          "Broke a 39-year barrier in Gwalior against South Africa, scoring the first-ever 200* in men's ODIs.",
        milestoneType: "record",
      },
      {
        eraOrYear: "2011",
        title: "2011 World Cup Triumph at Wankhede",
        description:
          "Fulfilled his lifelong dream in his sixth World Cup appearance, lifted on teammates' shoulders around Wankhede.",
        milestoneType: "trophy",
      },
      {
        eraOrYear: "2013",
        title: "200th Test & Wankhede Nivriti Speech",
        description:
          "Completed his 200th Test match and bid farewell with one of sport's most emotional retirement speeches.",
        milestoneType: "nivriti",
      },
    ],
  },
  {
    id: "vault-india-cricket",
    slug: "india-cricket-team",
    name: "Team India (Cricket)",
    category: "cricket",
    entityType: "team",
    tagline: "Men in Blue — 1983 Pioneers to 2024 & 2025 Back-to-Back ICC Champions",
    summary:
      "The India national cricket team (BCCI) is the heartbeat of Indian sport—evolving from Kapil Dev's 1983 underdog triumph through the Tendulkar-Dravid-Ganguly golden generation and Dhoni's ICC treble into Rohit Sharma's ruthless modern white-ball and Test powerhouse.",
    imageUrl: "/images/vaults/india-cricket.png",
    coverUrl: "/images/vaults/india-cricket-cover.jpg",
    nivritiStatus: "Active World Champions · #1 Era",
    nivritiNotes:
      "Transitioned through multiple legendary captaincy eras—Kapil, Ganguly, Dhoni, Kohli, and Rohit—each leaving a distinct legacy while nurturing the next wave of Yashasvi Jaiswal, Shubman Gill, and Jasprit Bumrah.",
    newsQuery: "India national cricket team BCCI",
    sortOrder: 3,
    metadata: {
      roleOrPosition: "National Cricket Team (BCCI)",
      origin: "India",
      keyStats: [
        { label: "ODI World Cups", value: "2 (1983, 2011)" },
        { label: "T20 World Cups", value: "2 (2007, 2024)" },
        { label: "Champions Trophy", value: "3 (2002*, 2013, 2025)" },
        { label: "Home Fortress", value: "Eden Gardens / Wankhede" },
      ],
      tags: ["Cricket", "Team India", "BCCI", "ICC Champions"],
      watchlist: [
        "[x] 1983 & 2011 ODI World Cup Titles",
        "[x] 2007 & 2024 T20 World Cup Victories",
        "[ ] Track Upcoming India Test & White-Ball Series",
      ],
    },
    timeline: [
      {
        eraOrYear: "1983",
        title: "Kapil's Devils Conquer Lord's",
        description:
          "Defeated the mighty West Indies at Lord's to win India's first World Cup and ignite cricket fever nationwide.",
        milestoneType: "trophy",
      },
      {
        eraOrYear: "2000–2007",
        title: "Ganguly's Fearless Core & 2007 T20 Triumph",
        description:
          "Sourav Ganguly rebuilt India's overseas grit; MS Dhoni's young squad won the inaugural 2007 T20 World Cup in Johannesburg.",
        milestoneType: "era",
      },
      {
        eraOrYear: "2011–2013",
        title: "2011 ODI World Cup & 2013 Champions Trophy",
        description:
          "Lifted the World Cup at Wankhede after 28 years and completed the ICC white-ball sweep in England.",
        milestoneType: "trophy",
      },
      {
        eraOrYear: "2024–2025",
        title: "Unbeaten T20 WC & Champions Trophy Double",
        description:
          "Rohit Sharma's Team India went undefeated to clinch both the 2024 T20 World Cup and 2025 Champions Trophy.",
        milestoneType: "trophy",
      },
    ],
  },
  {
    id: "vault-mumbai-indians",
    slug: "mumbai-indians-ipl",
    name: "Mumbai Indians (IPL)",
    category: "cricket",
    entityType: "team",
    tagline: "Duniya Hila Denge — 5-Time IPL Champions & Wankhede Fortress",
    summary:
      "Mumbai Indians is one of the most iconic franchises in T20 history—famous for scouting world-class Indian talent (Jasprit Bumrah, Hardik Pandya, Suryakumar Yadav, Tilak Varma) and dominating IPL playoffs with five championship titles.",
    imageUrl: "/images/vaults/mumbai-indians.png",
    coverUrl: "/images/vaults/mumbai-indians-cover.jpg",
    nivritiStatus: "Active IPL Powerhouse · 5x Champions",
    nivritiNotes:
      "Guided initially by Sachin Tendulkar and Ricky Ponting before Rohit Sharma forged a 5-title dynasty (2013–2020), now entering a fresh chapter with Hardik Pandya, Bumrah, SKY, and Rohit.",
    newsQuery: "Mumbai Indians IPL cricket",
    sortOrder: 4,
    metadata: {
      roleOrPosition: "IPL Franchise",
      origin: "Wankhede Stadium, Mumbai",
      keyStats: [
        { label: "IPL Titles", value: "5 (2013, 15, 17, 19, 20)" },
        { label: "CLT20 Titles", value: "2 (2011, 2013)" },
        { label: "Home Ground", value: "Wankhede Stadium" },
        { label: "Core Stars", value: "Rohit, Bumrah, SKY, Hardik" },
      ],
      tags: ["IPL", "Mumbai Indians", "Cricket", "Wankhede"],
      watchlist: [
        "[x] 5 IPL Championships (2013, 2015, 2017, 2019, 2020)",
        "[ ] Next IPL Season Squad & Wankhede Fixtures",
      ],
    },
    timeline: [
      {
        eraOrYear: "2008–2011",
        title: "Sachin Era & 2011 Champions League T20",
        description:
          "Led by icon player Sachin Tendulkar, MI reached the 2010 IPL final and won their first trophy at CLT20 2011.",
        milestoneType: "era",
      },
      {
        eraOrYear: "2013",
        title: "Rohit Becomes Captain & First IPL Trophy",
        description:
          "Mid-season captaincy shift to Rohit Sharma sparked a historic run, defeating CSK at Eden Gardens.",
        milestoneType: "trophy",
      },
      {
        eraOrYear: "2015–2019",
        title: "Odd-Year Dominance & Last-Ball Thrillers",
        description:
          "Clinched titles in 2015, 2017 (by 1 run), and 2019 (by 1 run via Malinga's final-ball yorker).",
        milestoneType: "trophy",
      },
      {
        eraOrYear: "2020–Present",
        title: "2020 Back-to-Back Crown & New Core Era",
        description:
          "Dominated IPL 2020 to lift a record 5th title and continues building around India's premier T20 core.",
        milestoneType: "milestone",
      },
    ],
  },
  {
    id: "vault-kabaddi-india",
    slug: "team-india-pkl-kabaddi",
    name: "Team India & Pro Kabaddi League",
    category: "kabaddi",
    entityType: "league",
    tagline: "Mat Grit, Last-Second Super Raids & India's Indigenous Powerhouse",
    summary:
      "From rural soil mats to floodlit Pro Kabaddi League arenas, Kabaddi combines breath control, split-second agility, and fearless teamwork—led globally by Team India and showcased daily in the PKL.",
    imageUrl: "/images/vaults/kabaddi-india.jpg",
    coverUrl: "/images/vaults/kabaddi-india.jpg",
    nivritiStatus: "Active · PKL & Asian Games Champions",
    nivritiNotes:
      "Indian Kabaddi reclaimed Asian Games Gold (2023) and continues evolving through PKL's modern tactical eras—from Pardeep Narwal's Dubki dominance to the new wave of athletic all-rounders.",
    newsQuery: "Pro Kabaddi League PKL India Kabaddi",
    sortOrder: 3,
    metadata: {
      roleOrPosition: "National Team & Premier League",
      origin: "India",
      keyStats: [
        { label: "Kabaddi World Cups", value: "All Won (Std)" },
        { label: "PKL Launch", value: "2014" },
        { label: "Asian Games Gold", value: "8x Men's" },
        { label: "Core Skills", value: "Dubki, Lion Jump, Ankle Hold" },
      ],
      tags: ["Kabaddi", "Team India", "PKL", "Telugu Titans", "Raiders"],
      watchlist: [
        "[x] India Asian Games & Kabaddi World Cup Golds",
        "[ ] Follow Pro Kabaddi League Live Matchups",
        "[ ] Track Telugu Titans & Star Raiders Stats",
      ],
    },
    timeline: [
      {
        eraOrYear: "1990",
        title: "Asian Games Entry & Indian Dominance",
        description:
          "Kabaddi debuted at the 1990 Beijing Asian Games, launching India's long golden run on the continental stage.",
        milestoneType: "debut",
      },
      {
        eraOrYear: "2014",
        title: "Pro Kabaddi League Revolution",
        description:
          "PKL Season 1 brought indoor mats, analytics, and prime-time stardom to Indian households.",
        milestoneType: "era",
      },
      {
        eraOrYear: "2016",
        title: "2016 Kabaddi World Cup Comeback",
        description:
          "Ajay Thakur's second-half magic helped India defeat Iran in a thrilling final in Ahmedabad.",
        milestoneType: "trophy",
      },
      {
        eraOrYear: "2017–2021",
        title: "Record-Breaking PKL Era",
        description:
          "Pardeep Narwal, Pawan Sehrawat, and Naveen Kumar pushed raiding and scoring records to new heights.",
        milestoneType: "record",
      },
      {
        eraOrYear: "2023–Present",
        title: "Asian Games Gold & New PKL Stars",
        description:
          "Team India reclaimed gold in Hangzhou and PKL continues producing fearless young raiders and corner defenders.",
        milestoneType: "milestone",
      },
    ],
  },
  {
    id: "vault-fc-barcelona",
    slug: "fc-barcelona",
    name: "FC Barcelona",
    category: "football",
    entityType: "team",
    tagline: "Més que un club — La Masia, Tiki-Taka & Blaugrana Heritage",
    summary:
      "Founded in 1899, FC Barcelona represents possession-driven attacking football rooted in Cruyff's philosophy and La Masia's youth academy—evolving into a vibrant new generation led by young prodigies.",
    imageUrl: "/images/vaults/fc-barcelona.png",
    coverUrl: "/images/vaults/fc-barcelona-cover.jpg",
    nivritiStatus: "Active · La Liga & UEFA Champions League",
    nivritiNotes:
      "Transitioned beyond the legendary Messi-Busquets-Alba era into a fearless La Masia resurgence (Yamal, Pedri, Gavi, Cubarsí) and the rebuilt Spotify Camp Nou chapter.",
    newsQuery: "FC Barcelona football La Liga",
    sortOrder: 4,
    metadata: {
      roleOrPosition: "Football Club",
      origin: "Barcelona, Catalonia",
      keyStats: [
        { label: "UCL Titles", value: "5" },
        { label: "Trebles", value: "2 (2009, 2015)" },
        { label: "Founded", value: "1899" },
        { label: "Philosophy", value: "La Masia & Juego de Posición" },
      ],
      tags: ["Football", "Barca", "La Liga", "La Masia", "Culers"],
      watchlist: [
        "[x] 2009 & 2015 Historic Treble Seasons",
        "[ ] Follow La Liga & UCL Spotify Camp Nou Nights",
        "[ ] Track La Masia Breakthrough Talents",
      ],
    },
    timeline: [
      {
        eraOrYear: "1988–1994",
        title: "Johan Cruyff's Dream Team",
        description:
          "Cruyff installed total football and delivered Barcelona's first European Cup at Wembley in 1992.",
        milestoneType: "era",
      },
      {
        eraOrYear: "2008–2012",
        title: "Pep Guardiola & The 2009 Sextuple",
        description:
          "Xavi, Iniesta, Busquets, and Messi perfected Tiki-Taka—winning all 6 trophies in a single calendar year.",
        milestoneType: "trophy",
      },
      {
        eraOrYear: "2014–2015",
        title: "MSN & Second Continental Treble",
        description:
          "Messi, Suárez, and Neymar powered Luis Enrique's Barcelona to La Liga, Copa del Rey, and UCL glory in Berlin.",
        milestoneType: "trophy",
      },
      {
        eraOrYear: "2021–Present",
        title: "La Masia Reborn & Hansi Flick Era",
        description:
          "Following Messi's emotional Camp Nou exit, a homegrown core leads Barcelona's exciting high-pressing resurgence.",
        milestoneType: "milestone",
      },
    ],
  },
  {
    id: "vault-lionel-messi",
    slug: "lionel-messi",
    name: "Lionel Messi",
    category: "football",
    entityType: "player",
    tagline: "La Pulga — 8 Ballon d'Ors, World Champion & Football's Purest Playmaker",
    summary:
      "Lionel Andrés Messi Cuccittini combined unmatched dribbling balance, playmaking vision, and clinical finishing across nearly two decades at Barcelona before completing football with Argentina.",
    imageUrl: "/images/vaults/lionel-messi.jpg",
    coverUrl: "/images/vaults/lionel-messi.jpg",
    nivritiStatus: "Active Final Chapter · Completed Football (2022 WC)",
    nivritiNotes:
      "Achieved ultimate career completion (Nivriti of every football dream) by lifting the 2022 FIFA World Cup in Lusail and 2024 Copa América, now enjoying the twilight chapter at Inter Miami.",
    newsQuery: "Lionel Messi football Inter Miami Argentina",
    sortOrder: 5,
    metadata: {
      roleOrPosition: "Forward & Playmaker (#10)",
      origin: "Rosario, Argentina",
      keyStats: [
        { label: "Ballon d'Or", value: "8" },
        { label: "Goals in 2012", value: "91 (World Record)" },
        { label: "Career Trophies", value: "45+ (Most Ever)" },
        { label: "World Cup", value: "2022 Champion" },
      ],
      tags: ["Football", "Messi", "GOAT", "Argentina", "Barcelona"],
      watchlist: [
        "[x] 91 Goals Calendar Year Record (2012)",
        "[x] 2022 FIFA World Cup Champion & Golden Ball",
        "[x] Record 8x Ballon d'Or",
        "[ ] Inter Miami & Argentina Final Career Chapter",
      ],
    },
    timeline: [
      {
        eraOrYear: "2004",
        title: "FC Barcelona Senior Debut",
        description:
          "Entered against Espanyol at age 17, beginning the greatest club stint in football history.",
        milestoneType: "debut",
      },
      {
        eraOrYear: "2012",
        title: "91 Goals in a Calendar Year",
        description:
          "Shattered Gerd Müller's 40-year record with 91 goals across club and country in 2012.",
        milestoneType: "record",
      },
      {
        eraOrYear: "2021",
        title: "Copa América Breakthrough at Maracanã",
        description:
          "Captained Argentina to their first major trophy in 28 years, ending international heartbreak.",
        milestoneType: "trophy",
      },
      {
        eraOrYear: "2022",
        title: "Lusail World Cup Glory",
        description:
          "Delivered 7 goals and 3 assists in Qatar—culminating in an unforgettable final triumph over France.",
        milestoneType: "nivriti",
      },
    ],
  },
  {
    id: "vault-pawan-kalyan",
    slug: "pawan-kalyan",
    name: "Pawan Kalyan",
    category: "tollywood",
    entityType: "actor",
    tagline: "Power Star — Cult Tollywood Icon, Trendsetter & People's Leader",
    summary:
      "Konidela Kalyan Babu (Pawan Kalyan) redefined Telugu cinema style, youth culture, and background-score mania from Tholi Prema and Kushi to Gabbar Singh—while balancing cinema with public service.",
    imageUrl: "/images/vaults/pawan-kalyan.jpg",
    coverUrl: "/images/vaults/pawan-kalyan.jpg",
    nivritiStatus: "Active Cinema & Deputy CM of Andhra Pradesh",
    nivritiNotes:
      "Balances monumental governance responsibilities in Andhra Pradesh alongside awaited theatrical events like They Call Him OG, Hari Hara Veera Mallu, and Ustaad Bhagat Singh.",
    newsQuery: "Pawan Kalyan Tollywood movies OG",
    sortOrder: 6,
    metadata: {
      roleOrPosition: "Actor, Martial Artist & Leader",
      origin: "Bapatla / Andhra Pradesh",
      keyStats: [
        { label: "Debut Film", value: "1996" },
        { label: "Cult Classics", value: "Tholi Prema, Kushi, Jalsa" },
        { label: "Mass Blockbusters", value: "Gabbar Singh, Attarintiki Daredi" },
        { label: "Upcoming", value: "OG, HHVM, Ustaad" },
      ],
      tags: ["Tollywood", "Power Star", "Telugu Cinema", "OG"],
      watchlist: [
        "[x] Tholi Prema (1998) — National Award Classic",
        "[x] Kushi (2001) — Cult Youth Phenomenon",
        "[x] Jalsa (2008) — Trivikram Entertainer",
        "[x] Gabbar Singh (2012) — All-Time Mass Blockbuster",
        "[x] Attarintiki Daredi (2013) — Industry Record",
        "[ ] They Call Him OG — High-Octane Action",
        "[ ] Hari Hara Veera Mallu — Period Epic",
        "[ ] Ustaad Bhagat Singh — Mass Entertainer",
      ],
    },
    timeline: [
      {
        eraOrYear: "1996–1998",
        title: "Debut & National Award Winner Tholi Prema",
        description:
          "Debuted in Akkada Ammayi Ikkada Abbayi (1996) and delivered the timeless romantic classic Tholi Prema (1998).",
        milestoneType: "movie",
      },
      {
        eraOrYear: "2001",
        title: "Kushi Craze Across Telugu States",
        description:
          "S.J. Suryah's Kushi turned Pawan Kalyan's mannerisms and fashion into an unforgettable cultural phenomenon.",
        milestoneType: "movie",
      },
      {
        eraOrYear: "2008–2013",
        title: "Jalsa, Gabbar Singh & Attarintiki Daredi",
        description:
          "Created box-office history and massive fan euphoria with back-to-back industry-defining blockbusters.",
        milestoneType: "record",
      },
      {
        eraOrYear: "2021–Present",
        title: "Vakeel Saab, Bheemla Nayak & OG Era",
        description:
          "Returned to roaring theaters while leading on the political front in Andhra Pradesh.",
        milestoneType: "milestone",
      },
    ],
  },
  {
    id: "vault-janasena-party",
    slug: "janasena-party",
    name: "Janasena Party",
    category: "politics",
    entityType: "party",
    tagline: "Ideology-First Public Service — From 2014 Foundation to 2024 Historic Mandate",
    summary:
      "Founded by Pawan Kalyan on 14 March 2014, Janasena Party champions constitutional accountability, youth empowerment, farmer welfare, and regional development across Andhra Pradesh.",
    imageUrl: "/images/vaults/janasena-party.png",
    coverUrl: "/images/vaults/janasena-party.jpg",
    nivritiStatus: "Active Governing Coalition · 100% Strike Rate (2024)",
    nivritiNotes:
      "Overcame a decade of electoral setbacks in 2019 to win every single contested seat (21 Assembly & 2 Lok Sabha) in the 2024 Andhra Pradesh elections, entering active governance.",
    newsQuery: "Janasena Party Pawan Kalyan Andhra Pradesh",
    sortOrder: 7,
    metadata: {
      roleOrPosition: "Political Party (Glass Tumbler Symbol)",
      origin: "Andhra Pradesh & Telangana",
      keyStats: [
        { label: "Founded", value: "14 Mar 2014" },
        { label: "2024 Assembly Seats", value: "21 / 21 (100%)" },
        { label: "2024 Lok Sabha", value: "2 / 2 (100%)" },
        { label: "Core Pillars", value: "7 Ideals (Sidhanthalu)" },
      ],
      tags: ["Janasena", "Andhra Pradesh", "Pawan Kalyan", "Governance"],
      watchlist: [
        "[x] 2024 Historic 100% Strike Rate Election Sweep",
        "[ ] Track Kakinada / Pithapuram Constituency Updates",
        "[ ] Follow AP Infrastructure & Governance Briefs",
      ],
    },
    timeline: [
      {
        eraOrYear: "March 2014",
        title: "Party Formation in Hyderabad",
        description:
          "Pawan Kalyan launched Janasena Party on 14 March 2014 with seven foundational ideals focused on questioning without fear.",
        milestoneType: "debut",
      },
      {
        eraOrYear: "2018–2019",
        title: "Porata Yatra & First Electoral Test",
        description:
          "Camped across Andhra Pradesh listening to grassroots issues; faced a tough 2019 mandate but stayed on the ground.",
        milestoneType: "era",
      },
      {
        eraOrYear: "2023–2024",
        title: "Varahi Vijaya Yatra & NDA Alliance",
        description:
          "Consolidated anti-incumbency votes to prevent split opposition and toured every coastal and Godavari constituency.",
        milestoneType: "milestone",
      },
      {
        eraOrYear: "June 2024–Present",
        title: "100% Strike Rate Victory & Governance",
        description:
          "Swept all 21 MLA and 2 MP seats contested—including Pithapuram near Kakinada—marking a historic turnaround.",
        milestoneType: "trophy",
      },
    ],
  },
  {
    id: "vault-kakinada-andhra",
    slug: "kakinada-andhra-pradesh",
    name: "Kakinada & Andhra Pradesh",
    category: "local",
    entityType: "city",
    tagline: "Local Radar — Coastal Port City, Godavari Delta & State Pulse",
    summary:
      "Your default local intelligence stream covering Kakinada Smart City infrastructure, port & IT corridor news, Godavari delta updates, local culture/food, and Andhra Pradesh policy developments.",
    imageUrl: "/images/vaults/kakinada-andhra.jpg",
    coverUrl: "/images/vaults/kakinada-andhra.jpg",
    nivritiStatus: "Live Local Radar · Default Location",
    nivritiNotes:
      "Continuously tracks civic projects, educational hubs, coastal development, and everyday opportunities around Kakinada and East Godavari.",
    newsQuery: "Kakinada Andhra Pradesh news development",
    sortOrder: 8,
    metadata: {
      roleOrPosition: "Default Local Region",
      origin: "Kakinada, East Godavari, AP",
      keyStats: [
        { label: "Region", value: "Coastal Andhra" },
        { label: "Known For", value: "Kakinada Kaja, Port, Coringa" },
        { label: "Focus", value: "Civic, Tech, Local Events" },
      ],
      tags: ["Kakinada", "Andhra Pradesh", "Local Radar", "Godavari"],
      watchlist: [
        "[x] Subbayya Gari Hotel Traditional Bhojanam",
        "[x] Kotaiah Kaja Authentic Kakinada Kaja",
        "[ ] Sunrise Ride at Hope Island & Coringa Mangroves",
        "[ ] Uppada Beach Weekend Evening",
      ],
    },
    timeline: [
      {
        eraOrYear: "Heritage",
        title: "The Planned Coastal Port & Pensioners' Paradise",
        description:
          "Famous for geometric street planning, Kakinada Deep Water Port, Coringa Wildlife Sanctuary, and iconic Kaja.",
        milestoneType: "era",
      },
      {
        eraOrYear: "Present",
        title: "Smart City, Godavari Growth & Tech Corridor",
        description:
          "Tracking ongoing urban upgrades, highway connectivity, industrial corridors, and local community initiatives.",
        milestoneType: "milestone",
      },
    ],
  },
  {
    id: "vault-tech-teaching",
    slug: "software-and-teaching-studio",
    name: "QA Automation, Perf & AI Craft",
    category: "tech",
    entityType: "topic",
    tagline: "4+ Yrs QA Automation, Performance Engineering (k6/JMeter) & AI in QA",
    summary:
      "Karthik's core engineering & teaching hub—blending 4+ years of QA Automation (Playwright, Selenium, Cypress) and Performance Engineering (JMeter, k6) with modern AI in QA, LLM evaluation, and agentic test workflows.",
    imageUrl: "/images/vaults/tech-teaching.jpg",
    coverUrl: "/images/vaults/tech-teaching.jpg",
    nivritiStatus: "4+ Yrs QA & Performance · AI-in-QA Frontier",
    nivritiNotes:
      "Built to capture QA & performance breakthroughs, AI test-agent experiments, and turn daily discoveries into clear workshops.",
    newsQuery: "AI in QA Playwright k6 performance testing software engineering",
    sortOrder: 9,
    metadata: {
      roleOrPosition: "QA Automation & Performance Engineer (4+ Yrs)",
      origin: "Kakinada / Remote",
      keyStats: [
        { label: "Experience", value: "4+ Yrs QA & Perf" },
        { label: "Automation", value: "Playwright, Selenium, Cypress" },
        { label: "Performance", value: "k6, JMeter, Load & API" },
        { label: "AI Frontier", value: "AI in QA, LLM Evals, Agents" },
      ],
      tags: ["QA Automation", "Performance", "AI in QA", "Playwright", "k6"],
      watchlist: [
        "[x] E2E UI & API Automation (Playwright / Selenium)",
        "[x] Load & Stress Testing Suites (JMeter / k6)",
        "[ ] AI Self-Healing Locators & Agentic QA Runner",
        "[ ] LLM & RAG Quality Evaluation Harness",
      ],
    },
    timeline: [
      {
        eraOrYear: "Foundation",
        title: "Full-Stack Web & Product Engineering",
        description:
          "Mastering React, Next.js App Router, Postgres data modeling, and crisp developer UX.",
        milestoneType: "era",
      },
      {
        eraOrYear: "Current Frontier",
        title: "AI-Native Systems, Agents & RAG",
        description:
          "Building tool-calling agents, pgvector semantic search, structured outputs, and teaching others how to ship them.",
        milestoneType: "milestone",
      },
    ],
  },
  {
    id: "vault-tollywood-radar",
    slug: "tollywood-and-telugu-cinema",
    name: "Tollywood & Pan-India Cinema",
    category: "tollywood",
    entityType: "topic",
    tagline: "Pawan Kalyan OG, Rajamouli Spectacles & Telugu Box Office Order",
    summary:
      "Dedicated tracker for Telugu Cinema blockbusters, FDFS celebrations, theatrical vs OTT schedules, classic re-releases, and box-office records across Andhra & Nizam.",
    imageUrl: "/images/vaults/pawan-kalyan.jpg",
    coverUrl: "/images/vaults/pawan-kalyan.jpg",
    nivritiStatus: "OG Hype & Pan-India Wave",
    nivritiNotes:
      "Follows Pawan Kalyan's Hari Hara Veera Mallu, OG, Ustaad Bhagat Singh alongside SSMB29, Spirit, and Telugu cinema classics.",
    newsQuery: "Tollywood Telugu cinema Pawan Kalyan OG box office",
    sortOrder: 10,
    metadata: {
      roleOrPosition: "Telugu Film Industry",
      origin: "Hyderabad / Andhra Pradesh",
      keyStats: [
        { label: "Top Watch", value: "OG & Hari Hara Veera Mallu" },
        { label: "Music", value: "Thaman & Devi Sri Prasad" },
        { label: "Market", value: "AP/TS + Overseas" },
      ],
      tags: ["Tollywood", "Pawan Kalyan", "OG", "Cinema"],
      watchlist: [
        "[ ] They Call Him OG — Theatrical FDFS",
        "[ ] Hari Hara Veera Mallu",
        "[ ] SSMB29 (Rajamouli x Mahesh)",
      ],
    },
    timeline: [
      {
        eraOrYear: "2008-2013",
        title: "Jalsa, Gabbar Singh & Attarintiki Daredi Phenomenon",
        description:
          "Historic theatrical celebrations across Kakinada & Coastal Andhra rewriting industry shares.",
        milestoneType: "era",
      },
      {
        eraOrYear: "2024-2026",
        title: "Pan-India & High-Octane Action Wave",
        description:
          "Sujeeth's OG hype, Pushpa/RRR global wave, and massive Telugu music albums.",
        milestoneType: "milestone",
      },
    ],
  },
  {
    id: "vault-telugu-titans-pkl",
    slug: "pro-kabaddi-and-telugu-titans",
    name: "Pro Kabaddi & Telugu Titans",
    category: "kabaddi",
    entityType: "team",
    tagline: "PKL Season Momentum, Do-or-Die Raids & Telugu Kabaddi Pride",
    summary:
      "Complete Pro Kabaddi League order, super raids, defensive tackle strategies, Telugu Titans campaigns, and Team India Asian Games kabaddi dominance.",
    imageUrl: "/images/vaults/kabaddi-india.jpg",
    coverUrl: "/images/vaults/kabaddi-india.jpg",
    nivritiStatus: "PKL Live Watch · High Intensity",
    nivritiNotes:
      "Following Telugu Titans' resurgence, Pawan Sehrawat raids, and India's international mat supremacy.",
    newsQuery: "Pro Kabaddi League Telugu Titans Pawan Sehrawat schedule",
    sortOrder: 11,
    metadata: {
      roleOrPosition: "Franchise & League",
      origin: "Hyderabad / Visakhapatnam",
      keyStats: [
        { label: "Format", value: "Pro Kabaddi League" },
        { label: "Signature", value: "Super 10s & High 5s" },
        { label: "Home Venues", value: "Gachibowli & Vizag" },
      ],
      tags: ["PKL", "Telugu Titans", "Kabaddi", "Super Raid"],
      watchlist: [
        "[x] Track PKL Standings & Points Table",
        "[ ] Telugu Titans Home Leg Matches",
      ],
    },
    timeline: [
      {
        eraOrYear: "2014-2022",
        title: "PKL Launch & Raid Machine Era",
        description:
          "Kabaddi transformed into prime-time Indian sports entertainment with Rahul Chaudhari, Pardeep Narwal, and Pawan Sehrawat.",
        milestoneType: "era",
      },
      {
        eraOrYear: "Present",
        title: "Next-Gen Defenders & Playoffs Push",
        description:
          "Fast-paced mat tactics, ankle holds, and franchise rebuilds.",
        milestoneType: "milestone",
      },
    ],
  },
  {
    id: "vault-ap-development",
    slug: "andhra-pradesh-development-radar",
    name: "Andhra Pradesh Growth & Infrastructure",
    category: "politics",
    entityType: "topic",
    tagline: "Kakinada Port/SEZ, Amaravati, Polavaram & Rural Digital Push",
    summary:
      "Tracking real civic progress, port & industrial corridors in Kakinada, IT parks in Vizag, Polavaram irrigation milestones, and Janasena governance initiatives.",
    imageUrl: "/images/vaults/kakinada-andhra.jpg",
    coverUrl: "/images/vaults/kakinada-andhra.jpg",
    nivritiStatus: "Active Civic Watch · AP Growth",
    nivritiNotes:
      "Tracking East Godavari & Coastal AP infrastructure, roads, panchayat digital services, and employment.",
    newsQuery: "Andhra Pradesh Kakinada port Amaravati Vizag IT development",
    sortOrder: 12,
    metadata: {
      roleOrPosition: "State Infrastructure & Civic Radar",
      origin: "Andhra Pradesh, India",
      keyStats: [
        { label: "Focus", value: "Ports, Roads & Tech Jobs" },
        { label: "Coastal Hubs", value: "Kakinada · Vizag · Amaravati" },
      ],
      tags: ["Andhra Pradesh", "Kakinada", "Amaravati", "Civic"],
    },
    timeline: [
      {
        eraOrYear: "2024-2026",
        title: "Infrastructure Revival & Smart City Corridors",
        description:
          "Renewed focus on Amaravati works, highway expansion, and coastal logistics hubs.",
        milestoneType: "milestone",
      },
    ],
  },
];

function loadGalleryManifest(
  slug: string,
  fallbackCover: string
): Array<{ url: string; caption?: string }> {
  try {
    const manifestPath = path.join(
      process.cwd(),
      "public",
      "images",
      "gallery",
      slug,
      "manifest.json"
    );
    if (fs.existsSync(manifestPath)) {
      const parsed = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // fallback below
  }
  return fallbackCover ? [{ url: fallbackCover, caption: slug }] : [];
}

let seededInProcess = false;

export async function ensureInitialDataSeeded() {
  if (seededInProcess) return;
  const db = getDb();

  const existingRows = await db
    .select({
      id: interestVaults.id,
      metadata: interestVaults.metadata,
    })
    .from(interestVaults);
  const existingMap = new Map(existingRows.map((r) => [r.id, r.metadata]));

  // Sync any newly added seed vaults, real images, & HD galleries
  for (const v of INITIAL_VAULTS) {
    const gallery = loadGalleryManifest(v.slug, v.coverUrl);
    if (!existingMap.has(v.id)) {
      await db
        .insert(interestVaults)
        .values({
          id: v.id,
          slug: v.slug,
          name: v.name,
          category: v.category,
          entityType: v.entityType,
          tagline: v.tagline,
          summary: v.summary,
          imageUrl: v.imageUrl,
          coverUrl: v.coverUrl,
          nivritiStatus: v.nivritiStatus,
          nivritiNotes: v.nivritiNotes,
          newsQuery: v.newsQuery,
          metadata: { ...v.metadata, gallery },
          isPinned: true,
          isArchived: false,
          sortOrder: v.sortOrder,
        })
        .onConflictDoNothing();

      for (let i = 0; i < v.timeline.length; i++) {
        const ev = v.timeline[i];
        await db.insert(timelineEvents).values({
          vaultId: v.id,
          title: ev.title,
          eraOrYear: ev.eraOrYear,
          sortOrder: i + 1,
          description: ev.description,
          milestoneType: ev.milestoneType,
        });
      }
    } else {
      const prevMeta = existingMap.get(v.id) ?? {};
      if (!prevMeta.gallery || prevMeta.gallery.length === 0) {
        await db
          .update(interestVaults)
          .set({
            imageUrl: v.imageUrl,
            coverUrl: v.coverUrl,
            metadata: { ...prevMeta, gallery },
          })
          .where(eq(interestVaults.id, v.id));
      }
    }
  }

  // Ensure default Daily Habits exist
  const [{ total: habitCount }] = await db
    .select({ total: count() })
    .from(dailyHabits);
  if (Number(habitCount) === 0) {
    await db
      .insert(dailyHabits)
      .values([
        {
          id: "habit-pulse-check",
          title: "Read Daily Pulse & Kakinada Local Radar",
          category: "local",
          targetNote: "5 mins every morning",
          sortOrder: 1,
        },
        {
          id: "habit-new-learning",
          title: "Log 1 New Software or AI Learning",
          category: "learning",
          targetNote: "Drop a crisp note in Studio",
          sortOrder: 2,
        },
        {
          id: "habit-teach-prepare",
          title: "Refine Something to Teach Others",
          category: "teaching",
          targetNote: "15 mins lesson crafting",
          sortOrder: 3,
        },
        {
          id: "habit-fitness-spirit",
          title: "Move & Train (Kabaddi / Football Energy)",
          category: "health",
          targetNote: "30 mins active movement",
          sortOrder: 4,
        },
        {
          id: "habit-reflect",
          title: "Evening Self-Improvement Check-in",
          category: "mindset",
          targetNote: "1 thing to improve tomorrow",
          sortOrder: 5,
        },
      ])
      .onConflictDoNothing();
  }

  // Ensure default Watchlist Items exist
  const [{ total: watchCount }] = await db
    .select({ total: count() })
    .from(watchlistItems);
  if (Number(watchCount) === 0) {
    await db
      .insert(watchlistItems)
      .values([
        {
          id: "watch-og-movie",
          title: "They Call Him OG (Pawan Kalyan)",
          domain: "tollywood",
          status: "queued",
          releaseOrDate: "Awaited Theatrical",
          notes: "Sujeeth directorial gangster action drama",
          imageUrl: "/images/vaults/pawan-kalyan.jpg",
        },
        {
          id: "watch-hhvm",
          title: "Hari Hara Veera Mallu",
          domain: "tollywood",
          status: "queued",
          releaseOrDate: "Upcoming Period Epic",
          notes: "Historical action adventure starring Pawan Kalyan",
          imageUrl: "/images/gallery/pawan-kalyan/photo-1.jpg",
        },
        {
          id: "watch-mi-ipl",
          title: "Mumbai Indians IPL Season Tracker",
          domain: "cricket",
          status: "watching",
          releaseOrDate: "IPL Season",
          notes: "Track Rohit, Bumrah, SKY, Hardik & Wankhede fixtures",
          imageUrl: "/images/vaults/mumbai-indians-cover.jpg",
        },
        {
          id: "watch-barca-ucl",
          title: "FC Barcelona La Liga & UCL Run",
          domain: "football",
          status: "watching",
          releaseOrDate: "2026–27 Season",
          notes: "Follow La Masia stars and Spotify Camp Nou nights",
          imageUrl: "/images/vaults/fc-barcelona-cover.jpg",
        },
        {
          id: "watch-pkl-season",
          title: "Pro Kabaddi League & Team India",
          domain: "kabaddi",
          status: "watching",
          releaseOrDate: "Live Season",
          notes: "Super raids, ankle holds & Telugu Titans updates",
          imageUrl: "/images/vaults/kabaddi-india.jpg",
        },
        {
          id: "watch-ai-agents-book",
          title: "Building Production AI Agents & pgvector RAG",
          domain: "tech",
          status: "watching",
          releaseOrDate: "Teaching Curriculum",
          notes: "Turn hands-on patterns into live teaching workshops",
          imageUrl: "/images/vaults/tech-teaching.jpg",
        },
      ])
      .onConflictDoNothing();
  }

  // Ensure default Countdowns exist
  const [{ total: cdCount }] = await db
    .select({ total: count() })
    .from(countdownEvents);
  if (Number(cdCount) === 0) {
    await db
      .insert(countdownEvents)
      .values([
        {
          id: "cd-ipl-season",
          title: "IPL 2027 Kickoff (Mumbai Indians)",
          category: "cricket",
          targetDate: "2027-03-22",
          venueOrNote: "Wankhede Stadium · Watch Rohit, Bumrah & SKY",
        },
        {
          id: "cd-barca-clasico",
          title: "FC Barcelona Spring UCL Knockouts",
          category: "football",
          targetDate: "2027-04-06",
          venueOrNote: "Spotify Camp Nou Nights",
        },
        {
          id: "cd-og-tollywood",
          title: "Pawan Kalyan Theatrical Watch",
          category: "tollywood",
          targetDate: "2027-01-14",
          venueOrNote: "Sankranti Cinema Season",
        },
        {
          id: "cd-pkl-next",
          title: "Pro Kabaddi League Action",
          category: "kabaddi",
          targetDate: "2027-02-10",
          venueOrNote: "Team India & PKL Raiders",
        },
      ])
      .onConflictDoNothing();
  }

  // Ensure default Kakinada & Andhra Pradesh Local Spots exist cleanly
  await db
    .insert(localSpots)
    .values([
      {
        id: "spot-coringa",
        name: "Coringa Wildlife Sanctuary",
        area: "Coringa, Kakinada",
        category: "nature",
        notes: "India's second-largest mangrove stretch with wooden boardwalks & boat rides.",
        rating: 5,
        visited: true,
      },
      {
        id: "spot-beach",
        name: "Kakinada & Uppada Beach Road",
        area: "Coastal Highway, Kakinada",
        category: "hangout",
        notes: "Evening sea breeze, sunset drives, and coastal sunrise walks.",
        rating: 5,
        visited: true,
      },
      {
        id: "spot-subbayya",
        name: "Subbayya Gari Hotel & Kakinada Kaja",
        area: "Rama Rao Peta, Kakinada",
        category: "food",
        notes: "Iconic traditional Andhra meals (Butta Bhojanam) and authentic Kotayya Kaja.",
        rating: 5,
        visited: true,
      },
      {
        id: "spot-vivekananda",
        name: "Vivekananda Park & Smart City Waterfront",
        area: "Main Road, Kakinada",
        category: "civic",
        notes: "Green city hangout and urban development landmark.",
        rating: 4,
        visited: true,
      },
      {
        id: "spot-hope-island",
        name: "Hope Island & Kakinada Bay Boat Ride",
        area: "Kakinada Coast, Bay of Bengal",
        category: "travel",
        notes: "Scenic tadpole-shaped sandspit sheltering Kakinada harbor; calm boat trip spot.",
        rating: 5,
        visited: false,
      },
      {
        id: "spot-uppada",
        name: "Uppada Handloom Village & Coastal Cliff",
        area: "Uppada, East Godavari",
        category: "travel",
        notes: "Famous Jamdani silk weavers, fresh fish market, and scenic coastal highway.",
        rating: 5,
        visited: true,
      },
      {
        id: "spot-annavaram",
        name: "Annavaram Satyanarayana Swamy Temple",
        area: "Ratnagiri Hill, Kakinada District",
        category: "travel",
        notes: "Hilltop temple overlooking Pampa River, iconic wheat ravva prasadam (~45 km from city).",
        rating: 5,
        visited: true,
      },
      {
        id: "spot-yanam",
        name: "Yanam Godavari Riverfront & Tower",
        area: "Yanam (30 mins from Kakinada)",
        category: "hangout",
        notes: "French heritage touches, riverfront promenade, and quiet weekend drive.",
        rating: 4,
        visited: true,
      },
      {
        id: "spot-vizag-rk",
        name: "Visakhapatnam RK Beach & Kailasagiri",
        area: "Vizag, Coastal AP",
        category: "travel",
        notes: "Tech parks, Rushikonda coast, submarine museum, and hilltop bay views.",
        rating: 5,
        visited: true,
      },
      {
        id: "spot-araku",
        name: "Araku Valley & Lambasingi Coffee Drive",
        area: "Alluri Sitarama Raju District, AP",
        category: "nature",
        notes: "Misty Eastern Ghats valleys, Borra Caves, and winter coffee plantations.",
        rating: 5,
        visited: false,
      },
    ])
    .onConflictDoNothing();

  if (existingRows.length > 0) {
    seededInProcess = true;
    return;
  }

  // Seed default preferences
  await db
    .insert(userPreferences)
    .values({
      id: "owner",
      displayName: "Karthik",
      defaultCity: "Kakinada",
      defaultRegion: "Andhra Pradesh",
      preferredModel: "google/gemini-4-hydrogen",
      fastModel: "google/gemini-4-neon-fast",
    })
    .onConflictDoNothing();

  // Seed Interest Vaults + Timelines
  for (const v of INITIAL_VAULTS) {
    await db
      .insert(interestVaults)
      .values({
        id: v.id,
        slug: v.slug,
        name: v.name,
        category: v.category,
        entityType: v.entityType,
        tagline: v.tagline,
        summary: v.summary,
        imageUrl: v.imageUrl,
        coverUrl: v.coverUrl,
        nivritiStatus: v.nivritiStatus,
        nivritiNotes: v.nivritiNotes,
        newsQuery: v.newsQuery,
        metadata: v.metadata,
        isPinned: true,
        isArchived: false,
        sortOrder: v.sortOrder,
      })
      .onConflictDoNothing();

    for (let i = 0; i < v.timeline.length; i++) {
      const ev = v.timeline[i];
      await db.insert(timelineEvents).values({
        vaultId: v.id,
        title: ev.title,
        eraOrYear: ev.eraOrYear,
        sortOrder: i + 1,
        description: ev.description,
        milestoneType: ev.milestoneType,
      });
    }
  }

  // Seed initial Journey Entries (Past + Latest)
  await db
    .insert(journeyEntries)
    .values([
      {
        id: "journey-past-foundation",
        title: "Built My Software Engineering Foundation",
        chapter: "past",
        category: "career",
        dateLabel: "Past Chapter",
        occurredAt: new Date("2024-06-01T00:00:00Z"),
        summary:
          "Started shipping real-world web products, sharpening full-stack fundamentals, and discovering a passion for teaching complex software concepts simply.",
        details:
          "This entry is a starting milestone in your Past Journey archive. Edit it or add every milestone, project, education step, and memory from everything you've accomplished so far.",
        imageUrl: "/images/vaults/tech-teaching.jpg",
        tags: ["Software", "Foundations", "Past Journey"],
        highlights: [
          "Full-stack TypeScript & React mastery",
          "Started mentoring and organizing tech notes",
        ],
      },
      {
        id: "journey-latest-universe",
        title: "Launched My Personal AI Universe & Second Brain",
        chapter: "latest",
        category: "tech",
        dateLabel: "Dec 2026",
        occurredAt: new Date(),
        summary:
          "Built a dedicated AI-powered personal command center combining Cricket, Kabaddi, Football, Tollywood, Janasena, Kakinada local radar, RAG search, and my daily journey.",
        details:
          "Built on Next.js 16, Neon Postgres + pgvector, Better Auth, Vercel Blob, and Vercel AI SDK v7 agents. Every note, learning, and interest update lives in one customizable home.",
        imageUrl: "/images/hero-universe.jpg",
        tags: ["AI Agents", "RAG", "Personal OS", "Next.js"],
        highlights: [
          "pgvector semantic RAG over personal notes & vaults",
          "Customizable Interest Vaults with live RSS Pulse",
          "Dedicated Teaching Studio & Self-Improvement loop",
        ],
      },
    ])
    .onConflictDoNothing();

  // Seed initial Notes / Learnings / Teaching Post
  await db
    .insert(notesPosts)
    .values([
      {
        id: "post-teaching-rag",
        title: "How to Explain RAG + pgvector to Junior Developers",
        content:
          "Key teaching mental model: RAG isn't magic—it's just 3 clean steps: (1) Chunk & embed your real data into vectors, (2) Retrieve top-K nearest neighbors using cosine similarity when a question arrives, and (3) Ground the LLM prompt with those exact citations so it never hallucinates.",
        postType: "teaching",
        tags: ["RAG", "pgvector", "Teaching", "AI"],
        linkedVaultId: "vault-tech-teaching",
        teachingOutline: {
          targetAudience: "Intermediate web developers",
          duration: "25 mins",
          prerequisites: ["Basic SQL", "REST APIs", "JSON"],
          sections: [
            {
              heading: "1. Why LLMs Need Your Private Data",
              keyPoints: [
                "Pretraining cutoff vs live personal knowledge",
                "Context window limits vs retrieval",
              ],
              exampleIdea: "Ask an LLM about your own notes from yesterday",
            },
            {
              heading: "2. Embeddings & Cosine Similarity",
              keyPoints: [
                "Turning text into 1536-dimensional coordinates",
                "Storing vectors directly inside Postgres with pgvector HNSW index",
              ],
              exampleIdea: "Compare vector distance between 'Hitman' and 'Rohit Sharma'",
            },
            {
              heading: "3. Grounded Synthesis & Citations",
              keyPoints: [
                "Injecting retrieved chunks into system instructions",
                "Hybrid search: vector similarity + keyword fallback",
              ],
            },
          ],
          practiceTask: "Build a 1-endpoint RAG search over 10 personal markdown notes.",
        },
        aiSummary: "A 3-step teaching blueprint for explaining pgvector RAG clearly.",
        isPinned: true,
      },
      {
        id: "post-kakinada-growth",
        title: "Daily Improvement Check: Focus & Teaching Habit",
        content:
          "Goal for this week: Spend 20 minutes every evening logging one new thing I learned in software or noticed around Kakinada, and turn at least one learning per week into a teachable note.",
        postType: "improvement",
        tags: ["Habits", "Kakinada", "Self-Improvement"],
        linkedVaultId: "vault-kakinada-andhra",
        aiSummary: "Daily reflection habit linking software learnings to teaching.",
        isPinned: false,
      },
    ])
    .onConflictDoNothing();

  seededInProcess = true;
}
