// seed · the starting dataset.
// the ratings block is nevil's own, copied verbatim from the chat that built it.
// metadata (runtime, director, tags) was hand-entered, not pulled from a database.
// treat runtimes and credits as good-faith notes, not as a source of record.
// anything missing is null and shows as "owed" in the app. the tmdb seam replaces it later.

export const SEED = {
  "ratings": [
    { "title": "Arrival", "year": 2016, "score": 9.7 },
    { "title": "The Matrix", "year": 1999, "score": 9.5 },
    { "title": "Interstellar", "year": 2014, "score": 9.5 },
    { "title": "Spirited Away", "year": 2001, "score": 9.5, "animation": true },
    { "title": "Arrested Development S1-3", "year": 2003, "score": 9.4, "tv": true },
    { "title": "Spider-Man: Into the Spider-Verse", "year": 2018, "score": 9.4, "animation": true },
    { "title": "Parasite", "year": 2019, "score": 9.4 },
    { "title": "Heat", "year": 1995, "score": 9.3 },
    { "title": "Jurassic Park", "year": 1993, "score": 9.3 },
    { "title": "The Big Lebowski", "year": 1998, "score": 9.3 },
    { "title": "Whiplash", "year": 2014, "score": 9.3 },
    { "title": "Toy Story 3", "year": 2010, "score": 9.3, "animation": true },
    { "title": "Up", "year": 2009, "score": 9.3, "animation": true },
    { "title": "Sinners", "year": 2025, "score": 9.2, "note": "needs a screen" },
    { "title": "Andor", "year": 2022, "score": 9.2, "tv": true },
    { "title": "Fawlty Towers", "year": 1975, "score": 9.2, "tv": true },
    { "title": "Inception", "year": 2010, "score": 9.2 },
    { "title": "E.T. the Extra-Terrestrial", "year": 1982, "score": 9.2 },
    { "title": "Saving Private Ryan", "year": 1998, "score": 9.2 },
    { "title": "La La Land", "year": 2016, "score": 9.2 },
    { "title": "Dazed and Confused", "year": 1993, "score": 9.1 },
    { "title": "BlacKkKlansman", "year": 2018, "score": 9.1 },
    { "title": "What We Do in the Shadows", "year": 2014, "score": 9.1 },
    { "title": "The Dark Knight", "year": 2008, "score": 9.1 },
    { "title": "Oppenheimer", "year": 2023, "score": 9.1 },
    { "title": "Raiders of the Lost Ark", "year": 1981, "score": 9.1 },
    { "title": "Obsession", "score": 9.0, "note": "cinema watch; laptop rewatch was lacking" },
    { "title": "Goodfellas", "year": 1990, "score": 9.0 },
    { "title": "Mad Max: Fury Road", "year": 2015, "score": 9.0 },
    { "title": "Blade Runner 2049", "year": 2017, "score": 9.0 },
    { "title": "Dune", "year": 2021, "score": 9.0 },
    { "title": "Before Sunrise", "year": 1995, "score": 9.0 },
    { "title": "The Grand Budapest Hotel", "year": 2014, "score": 8.9 },
    { "title": "In Bruges", "year": 2008, "score": 8.8 },
    { "title": "Everybody Wants Some!!", "year": 2016, "score": 8.7 },
    { "title": "The Godfather", "year": 1972, "score": 8.7 },
    { "title": "The Departed", "year": 2006, "score": 8.7 },
    { "title": "Ratatouille", "year": 2007, "score": 8.7, "animation": true },
    { "title": "Hot Fuzz", "year": 2007, "score": 8.6 },
    { "title": "The Karate Kid", "year": 2010, "score": 8.6, "note": "a fun watch is sometimes all a movie needs to be" },
    { "title": "Knives Out", "year": 2019, "score": 8.5 },
    { "title": "Ocean's Eleven", "year": 2001, "score": 8.5 },
    { "title": "Top Gun: Maverick", "year": 2022, "score": 8.5 },
    { "title": "Everything Everywhere All at Once", "year": 2022, "score": 8.5 },
    { "title": "The Social Network", "year": 2010, "score": 8.4 },
    { "title": "Fargo", "year": 1996, "score": 8.4 },
    { "title": "Minority Report", "year": 2002, "score": 8.3 },
    { "title": "Inside Man", "year": 2006, "score": 8.3, "note": "huge spike lee fan" },
    { "title": "The Death of Stalin", "year": 2017, "score": 8.3 },
    { "title": "Seven Psychopaths", "year": 2012, "score": 8.3, "note": "no line wasted" },
    { "title": "A Fish Called Wanda", "year": 1988, "score": 8.3, "note": "stress-inducing comedic timing" },
    { "title": "The Fugitive", "year": 1993, "score": 8.2 },
    { "title": "Primal Fear", "year": 1996, "score": 8.2 },
    { "title": "Man of Steel", "year": 2013, "score": 8.2, "note": "aura farm" },
    { "title": "Logan Lucky", "year": 2017, "score": 8.2 },
    { "title": "Catch Me If You Can", "year": 2002, "score": 8.1 },
    { "title": "Shaun of the Dead", "year": 2004, "score": 8.1 },
    { "title": "Caught Stealing", "year": 2025, "score": 8.1 },
    { "title": "Snatch", "year": 2000, "score": 8.1 },
    { "title": "Pulp Fiction", "year": 1994, "score": 8.1 },
    { "title": "Die Hard", "year": 1988, "score": 8.1 },
    { "title": "The Adventures of Tintin", "year": 2011, "score": 7.9, "animation": true },
    { "title": "Edge of Tomorrow", "year": 2014, "score": 7.9, "love": true },
    { "title": "The Man from U.N.C.L.E.", "year": 2015, "score": 7.9 },
    { "title": "The World's End", "year": 2013, "score": 7.9 },
    { "title": "The Informant!", "year": 2009, "score": 7.9 },
    { "title": "Gone Girl", "year": 2014, "score": 7.9 },
    { "title": "Baby Driver", "year": 2017, "score": 7.9 },
    { "title": "Big Fish", "year": 2003, "score": 7.8 },
    { "title": "The Prestige", "year": 2006, "score": 7.8 },
    { "title": "Fracture", "year": 2007, "score": 7.8 },
    { "title": "Se7en", "year": 1995, "score": 7.8 },
    { "title": "Superbad", "year": 2007, "score": 7.8 },
    { "title": "Runaway Jury", "year": 2003, "score": 7.6 },
    { "title": "Glass Onion", "year": 2022, "score": 7.6 },
    { "title": "The Pink Panther 2", "year": 2009, "score": 7.5 },
    { "title": "The Pink Panther", "year": 2006, "score": 7.4 },
    { "title": "The Nice Guys", "year": 2016, "score": 7.3, "love": true, "note": "gosling in comedy is easy for me" },
    { "title": "Life of Pi", "year": 2012, "score": 7.2 },
    { "title": "Looper", "year": 2012, "score": 7.2 },
    { "title": "Source Code", "year": 2011, "score": 7.2, "note": "great concept, slightly poor execution" },
    { "title": "Kiss Kiss Bang Bang", "year": 2005, "score": 7.2 },
    { "title": "Mission: Impossible - Fallout", "year": 2018, "score": 7.2 },
    { "title": "Step Brothers", "year": 2008, "score": 7.2 },
    { "title": "Napoleon Dynamite", "year": 2004, "score": 7.0 },
    { "title": "Burn After Reading", "year": 2008, "score": 6.7, "note": "far more potential than what was done" },
    { "title": "The Dead Don't Die", "year": 2019, "score": 6.2, "note": "meta too on the nose" },
    { "title": "Marty Supreme", "year": 2025, "score": 4.0, "note": "pretentious" },
    // the thirty the app never got · copied on 19 sep 2026 from the chat tracker,
    // working notes not in this repo, by way of reference/reconcile_2026-09-19.md.
    // scores and notes verbatim. a film already a candidate or on the shelf takes the
    // rating under its own title and year, so it keeps its place on the map. "fast &
    // furious (original)" is the 2001 film, which the shelf holds as The Fast and the
    // Furious. a year marked wikidata was read off the film's article, not typed.
    { "title": "Shin Godzilla", "year": 2016, "score": 9.1, "note": "bureaucracy be wilding" },
    { "title": "White Chicks", "year": 2004, "score": 8.9, "history": [{ "score": 7.4, "love": false, "note": null, "date": null }] },
    { "title": "Godzilla Minus One", "year": 2023, "score": 8.7 },
    { "title": "The Rock", "year": 1996, "score": 8.7, "note": "rec hit" },
    { "title": "The Naked Gun", "year": 1988, "score": 8.7, "note": "rec hit; \"Leslie at his best\"" },
    { "title": "The Naked Gun", "year": 2025, "score": 8.4 },
    { "title": "Zoolander", "year": 2001, "score": 8.4, "note": "rec hit" },
    { "title": "Airplane!", "year": 1980, "score": 8.3, "note": "rec hit; \"too funny\"" },
    { "title": "Bullet Train", "year": 2022, "score": 8.2, "note": "rec hit" },
    { "title": "The Ministry of Ungentlemanly Warfare", "year": 2024, "score": 8.1, "note": "rec hit" },
    { "title": "The Host", "year": 2006, "score": 8.1, "note": "rec hit" },
    { "title": "Rush Hour 2", "year": 2001, "score": 8.1, "note": "sequel discount INVERTED for buddy chemistry" },
    { "title": "The Fall Guy", "year": 2024, "score": 7.9, "note": "rec" },
    { "title": "Con Air", "year": 1997, "score": 7.8, "note": "rec" },
    { "title": "Face/Off", "year": 1997, "score": 7.8, "note": "rec" },
    { "title": "Nobody", "year": 2021, "score": 7.8, "note": "rec" },
    { "title": "Johnny English", "year": 2003, "score": 7.8, "note": "rec" },
    { "title": "The Fast and the Furious", "year": 2001, "score": 7.7 },
    { "title": "Fast Five", "year": 2011, "score": 7.5 },
    { "title": "The Meg", "year": 2018, "score": 7.4, "note": "rec" },
    { "title": "Rush Hour", "year": 1998, "score": 7.4, "note": "rec" },
    { "title": "Jojo Rabbit", "year": 2019, "score": 7.3, "note": "rec" },
    { "title": "Liar Liar", "year": 1997, "score": 7.2, "note": "rec" },
    { "title": "Beverly Hills Cop", "year": 1984, "score": 7.1, "note": "rec; 80s decay" },
    { "title": "Twisters", "year": 2024, "score": 6.8 },
    { "title": "Geostorm", "year": 2017, "score": 6.8 },
    { "title": "The A-Team", "year": 2010, "score": 6.8, "note": "rec; nostalgia decay" },
    { "title": "Kong: Skull Island", "year": 2017, "score": 6.2, "note": "rec miss" },
    { "title": "San Andreas", "year": 2015, "score": 5.9 },
    { "title": "Greenland", "year": 2020, "score": 5.4, "note": "rec MISS" }
  ],
  "loved_unrated": ["Hunt for the Wilderpeople", "The Secret Life of Walter Mitty", "Chef", "Piku", "The Lunchbox", "The Firm", "The Rainmaker", "The Client", "A Few Good Men", "Volcano", "The Core"],
  "watchlist": [
    { "title": "The Sting", "year": 1973, "source": "long-standing" },
    { "title": "The Guard", "year": 2011, "source": "claude rec" },
    { "title": "Three Billboards Outside Ebbing, Missouri", "year": 2017, "source": "claude rec" }
  ],
  "rejected": [{ "title": "Game Night", "reason": "too adam sandler adjacent, too hollywood" }],
  "vetoed": [{ "title": "Stardust", "reason": "seen too many times" }]
};

// metadata for the rated titles, keyed by title. when two rated films share a title,
// the later one is keyed 'title year' and that key is read first.
// r = runtime in minutes, d = director, w = writer worth crediting, t = tags.
// null means the fact is owed. never guessed.
export const META = {
  'Arrival':                            { r: 116, d: 'Denis Villeneuve', t: ['big_scifi', 'emotional_craft'] },
  'The Matrix':                         { r: 136, d: 'Lana Wachowski, Lilly Wachowski', t: ['big_scifi', 'spectacle', 'boys'] },
  'Interstellar':                       { r: 169, d: 'Christopher Nolan', t: ['big_scifi', 'emotional_craft', 'spectacle'] },
  'Spirited Away':                      { r: 125, d: 'Hayao Miyazaki', t: ['elite_animation', 'emotional_craft'] },
  'Arrested Development S1-3':          { r: null, d: null, w: 'Mitchell Hurwitz', t: ['smart_dry'] },
  'Spider-Man: Into the Spider-Verse':  { r: 117, d: 'Bob Persichetti, Peter Ramsey, Rodney Rothman', w: 'Phil Lord', t: ['elite_animation', 'emotional_craft', 'spectacle'] },
  'Parasite':                           { r: 132, d: 'Bong Joon-ho', t: ['smart_dry', 'ensemble'] },
  'Heat':                               { r: 170, d: 'Michael Mann', t: ['ensemble', 'spectacle', 'heist', 'boys'] },
  'Jurassic Park':                      { r: 127, d: 'Steven Spielberg', t: ['spectacle', 'comfort', 'boys'] },
  'The Big Lebowski':                   { r: 117, d: 'Joel Coen, Ethan Coen', t: ['hangout', 'smart_dry', 'comfort'] },
  'Whiplash':                           { r: 106, d: 'Damien Chazelle', t: ['emotional_craft'] },
  'Toy Story 3':                        { r: 103, d: 'Lee Unkrich', t: ['elite_animation', 'emotional_craft', 'sequel'] },
  'Up':                                 { r: 96,  d: 'Pete Docter', t: ['elite_animation', 'emotional_craft'] },
  'Sinners':                            { r: null, d: 'Ryan Coogler', t: ['spectacle', 'emotional_craft'] },
  'Andor':                              { r: null, d: null, w: 'Tony Gilroy', t: ['smart_dry', 'emotional_craft'] },
  'Fawlty Towers':                      { r: null, d: null, w: 'John Cleese, Connie Booth', t: ['farce', 'smart_dry'] },
  'Inception':                          { r: 148, d: 'Christopher Nolan', t: ['big_scifi', 'heist', 'spectacle'] },
  'E.T. the Extra-Terrestrial':         { r: 115, d: 'Steven Spielberg', t: ['emotional_craft', 'comfort'] },
  'Saving Private Ryan':                { r: 169, d: 'Steven Spielberg', t: ['spectacle', 'emotional_craft'] },
  'La La Land':                         { r: 128, d: 'Damien Chazelle', t: ['emotional_craft'] },
  'Dazed and Confused':                 { r: 102, d: 'Richard Linklater', t: ['hangout', 'comfort'] },
  'BlacKkKlansman':                     { r: 135, d: 'Spike Lee', t: ['smart_dry', 'emotional_craft'] },
  'What We Do in the Shadows':          { r: 86,  d: 'Taika Waititi, Jemaine Clement', t: ['farce', 'smart_dry'] },
  'The Dark Knight':                    { r: 152, d: 'Christopher Nolan', t: ['spectacle', 'emotional_craft'] },
  'Oppenheimer':                        { r: 180, d: 'Christopher Nolan', t: ['spectacle', 'emotional_craft', 'ensemble'] },
  'Raiders of the Lost Ark':            { r: 115, d: 'Steven Spielberg', t: ['spectacle', 'comfort', 'boys'] },
  'Obsession':                          { r: null, d: null, t: ['spectacle'] },
  'Goodfellas':                         { r: 146, d: 'Martin Scorsese', t: ['ensemble'] },
  'Mad Max: Fury Road':                 { r: 120, d: 'George Miller', t: ['spectacle', 'boys'] },
  'Blade Runner 2049':                  { r: 164, d: 'Denis Villeneuve', t: ['big_scifi', 'spectacle', 'sequel'] },
  'Dune':                               { r: 155, d: 'Denis Villeneuve', t: ['big_scifi', 'spectacle'] },
  'Before Sunrise':                     { r: 101, d: 'Richard Linklater', t: ['emotional_craft', 'hangout'] },
  'The Grand Budapest Hotel':           { r: 99,  d: 'Wes Anderson', t: ['smart_dry', 'ensemble', 'farce'] },
  'In Bruges':                          { r: 107, d: 'Martin McDonagh', t: ['smart_dry', 'emotional_craft'] },
  'Everybody Wants Some!!':             { r: 117, d: 'Richard Linklater', t: ['hangout'] },
  'The Godfather':                      { r: 175, d: 'Francis Ford Coppola', t: ['ensemble'] },
  'The Departed':                       { r: 151, d: 'Martin Scorsese', t: ['ensemble'] },
  'Ratatouille':                        { r: 111, d: 'Brad Bird', t: ['elite_animation', 'emotional_craft'] },
  'Hot Fuzz':                           { r: 121, d: 'Edgar Wright', t: ['farce', 'smart_dry', 'boys'] },
  'The Karate Kid':                     { r: 140, d: 'Harald Zwart', t: ['comfort'] },
  'Knives Out':                         { r: 130, d: 'Rian Johnson', t: ['ensemble', 'smart_dry'] },
  "Ocean's Eleven":                     { r: 116, d: 'Steven Soderbergh', t: ['ensemble', 'heist'] },
  'Top Gun: Maverick':                  { r: 130, d: 'Joseph Kosinski', t: ['spectacle', 'sequel', 'boys'] },
  'Everything Everywhere All at Once':  { r: 139, d: 'Daniel Kwan, Daniel Scheinert', t: ['big_scifi', 'emotional_craft'] },
  'The Social Network':                 { r: 120, d: 'David Fincher', w: 'Aaron Sorkin', t: ['smart_dry'] },
  'Fargo':                              { r: 98,  d: 'Joel Coen, Ethan Coen', t: ['smart_dry'] },
  'Minority Report':                    { r: 145, d: 'Steven Spielberg', t: ['big_scifi', 'spectacle'] },
  'Inside Man':                         { r: 129, d: 'Spike Lee', t: ['heist', 'ensemble'] },
  'The Death of Stalin':                { r: 107, d: 'Armando Iannucci', t: ['smart_dry', 'farce', 'ensemble'] },
  'Seven Psychopaths':                  { r: 110, d: 'Martin McDonagh', t: ['smart_dry', 'meta_story_first', 'ensemble'] },
  'A Fish Called Wanda':                { r: 108, d: 'Charles Crichton', w: 'John Cleese', t: ['farce', 'ensemble'] },
  'The Fugitive':                       { r: 130, d: 'Andrew Davis', t: [] },
  'Primal Fear':                        { r: 129, d: 'Gregory Hoblit', t: [] },
  'Man of Steel':                       { r: 143, d: 'Zack Snyder', t: ['spectacle', 'boys'] },
  'Logan Lucky':                        { r: 118, d: 'Steven Soderbergh', t: ['heist', 'ensemble', 'hangout'] },
  'Catch Me If You Can':                { r: 141, d: 'Steven Spielberg', t: ['comfort'] },
  'Shaun of the Dead':                  { r: 99,  d: 'Edgar Wright', t: ['farce', 'smart_dry', 'boys'] },
  'Caught Stealing':                    { r: null, d: 'Darren Aronofsky', t: ['ensemble'] },
  'Snatch':                             { r: 104, d: 'Guy Ritchie', t: ['ensemble', 'farce', 'heist', 'boys'] },
  'Pulp Fiction':                       { r: 154, d: 'Quentin Tarantino', t: ['ensemble', 'smart_dry'] },
  'Die Hard':                           { r: 132, d: 'John McTiernan', t: ['comfort', 'spectacle', 'boys'] },
  'The Adventures of Tintin':           { r: 107, d: 'Steven Spielberg', t: ['spectacle'] },
  'Edge of Tomorrow':                   { r: 113, d: 'Doug Liman', t: ['big_scifi', 'spectacle', 'boys'] },
  'The Man from U.N.C.L.E.':            { r: 116, d: 'Guy Ritchie', t: ['ensemble', 'heist', 'boys'] },
  "The World's End":                    { r: 109, d: 'Edgar Wright', t: ['farce', 'hangout', 'boys'] },
  'The Informant!':                     { r: 108, d: 'Steven Soderbergh', t: ['smart_dry'] },
  'Gone Girl':                          { r: 149, d: 'David Fincher', t: ['grim_no_warmth'] },
  'Baby Driver':                        { r: 113, d: 'Edgar Wright', t: ['heist', 'spectacle', 'boys'] },
  'Big Fish':                           { r: 125, d: 'Tim Burton', t: ['emotional_craft'] },
  'The Prestige':                       { r: 130, d: 'Christopher Nolan', t: [] },
  'Fracture':                           { r: 113, d: 'Gregory Hoblit', t: [] },
  'Se7en':                              { r: 127, d: 'David Fincher', t: ['grim_no_warmth'] },
  'Superbad':                           { r: 113, d: 'Greg Mottola', t: ['broad_comedy', 'hangout', 'boys'] },
  'Runaway Jury':                       { r: 127, d: 'Gary Fleder', t: [] },
  'Glass Onion':                        { r: 139, d: 'Rian Johnson', t: ['ensemble', 'smart_dry', 'sequel'] },
  'The Pink Panther 2':                 { r: 92,  d: 'Harald Zwart', t: ['broad_comedy', 'farce', 'sequel'] },
  'The Pink Panther':                   { r: 93,  d: 'Shawn Levy', t: ['broad_comedy', 'farce'] },
  'The Nice Guys':                      { r: 116, d: 'Shane Black', cast: ['Ryan Gosling'], t: ['smart_dry', 'farce'] },
  'Life of Pi':                         { r: 127, d: 'Ang Lee', t: ['spectacle'] },
  'Looper':                             { r: 119, d: 'Rian Johnson', t: ['big_scifi'] },
  'Source Code':                        { r: 93,  d: 'Duncan Jones', t: ['big_scifi'] },
  'Kiss Kiss Bang Bang':                { r: 103, d: 'Shane Black', t: ['smart_dry', 'meta_story_first', 'farce'] },
  'Mission: Impossible - Fallout':      { r: 147, d: 'Christopher McQuarrie', t: ['action_no_feeling', 'spectacle', 'sequel', 'boys'] },
  'Step Brothers':                      { r: 98,  d: 'Adam McKay', t: ['broad_comedy', 'boys'] },
  'Napoleon Dynamite':                  { r: 96,  d: 'Jared Hess', t: ['broad_comedy', 'hangout'] },
  'Burn After Reading':                 { r: 96,  d: 'Joel Coen, Ethan Coen', t: ['smart_dry', 'shrug_ending', 'ensemble'] },
  "The Dead Don't Die":                 { r: 104, d: 'Jim Jarmusch', t: ['meta_on_nose', 'ensemble'] },
  'Marty Supreme':                      { r: null, d: null, t: [] },
  // the thirty from the chat tracker, 19 sep 2026. a candidate's row is copied from
  // POOL below and a shelf title's from src/catalog_dormant.js, as they stood, and
  // src says so: shelf rows are from memory, and a looked-up row's year was read
  // off its wikipedia article. a film
  // that was nowhere has its runtime and director owed; the links lookup may show
  // them from wikidata, with the source printed (FL-26). tags on those are a session's
  // read, like every tag here.
  'Shin Godzilla':                      { src: 'looked up', r: null, d: null, t: ['spectacle', 'smart_dry'] },
  'White Chicks':                       { src: 'looked up', r: null, d: null, t: ['broad_comedy', 'farce', 'boys'] },
  'Godzilla Minus One':                 { r: 125, d: 'Takashi Yamazaki', t: ['boys', 'spectacle', 'emotional_craft'] },
  'The Rock':                           { r: 136, d: 'Michael Bay', t: ['boys', 'spectacle'] },
  // two films share this title. a row keyed 'title year' wins over the bare title.
  'The Naked Gun 2025':                 { src: 'looked up', r: null, d: null, t: ['farce'] },
  'The Naked Gun':                      { src: 'shelf', r: null, d: 'David Zucker', cast: ['Leslie Nielsen', 'Priscilla Presley', 'Ricardo Montalban'], t: ['farce', 'broad_comedy'] },
  'Zoolander':                          { src: 'shelf', r: null, d: 'Ben Stiller', cast: ['Ben Stiller', 'Owen Wilson', 'Will Ferrell'], t: ['farce', 'broad_comedy'] },
  'Airplane!':                          { src: 'shelf', r: null, d: 'Jim Abrahams, David Zucker, Jerry Zucker', cast: ['Robert Hays', 'Julie Hagerty', 'Leslie Nielsen'], t: ['farce', 'broad_comedy'] },
  'Bullet Train':                       { src: 'shelf', r: null, d: 'David Leitch', cast: ['Brad Pitt', 'Joey King', 'Aaron Taylor-Johnson'], t: ['boys', 'farce', 'action_no_feeling'] },
  'The Ministry of Ungentlemanly Warfare': { src: 'looked up', r: null, d: null, t: ['boys', 'ensemble'] },
  'The Host':                           { src: 'shelf', r: null, d: 'Bong Joon-ho', cast: ['Song Kang-ho', 'Bae Doona'], t: ['big_scifi'] },
  'Rush Hour 2':                        { src: 'looked up', r: null, d: null, t: ['boys', 'farce', 'sequel'] },
  'The Fall Guy':                       { src: 'looked up', r: null, d: null, t: ['boys', 'spectacle'] },
  'Con Air':                            { src: 'shelf', r: null, d: 'Simon West', cast: ['Nicolas Cage', 'John Malkovich', 'John Cusack'], t: ['boys', 'action_no_feeling'] },
  'Face/Off':                           { r: 138, d: 'John Woo', t: ['boys', 'spectacle'] },
  'Nobody':                             { src: 'shelf', r: null, d: 'Ilya Naishuller', cast: ['Bob Odenkirk', 'Connie Nielsen', 'Aleksey Serebryakov'], t: ['boys', 'action_no_feeling'] },
  'Johnny English':                     { src: 'looked up', r: null, d: null, t: ['farce', 'broad_comedy'] },
  'The Fast and the Furious':           { src: 'shelf', r: null, d: 'Rob Cohen', cast: ['Vin Diesel', 'Paul Walker', 'Michelle Rodriguez'], t: ['boys', 'spectacle'] },
  'Fast Five':                          { r: 130, d: 'Justin Lin', t: ['boys', 'spectacle', 'ensemble', 'heist', 'sequel'] },
  'The Meg':                            { src: 'looked up', r: null, d: null, t: ['boys', 'action_no_feeling'] },
  'Rush Hour':                          { src: 'looked up', r: null, d: null, t: ['boys', 'farce'] },
  'Jojo Rabbit':                        { r: 108, d: 'Taika Waititi', t: ['farce', 'emotional_craft'] },
  'Liar Liar':                          { src: 'looked up', r: null, d: null, t: ['broad_comedy'] },
  'Beverly Hills Cop':                  { src: 'looked up', r: null, d: null, t: ['boys', 'farce'] },
  'Twisters':                           { src: 'looked up', r: null, d: null, t: ['spectacle', 'action_no_feeling'] },
  'Geostorm':                           { src: 'looked up', r: null, d: null, t: ['spectacle', 'action_no_feeling'] },
  'The A-Team':                         { src: 'looked up', r: null, d: null, t: ['boys', 'action_no_feeling', 'ensemble'] },
  'Kong: Skull Island':                 { src: 'shelf', r: null, d: 'Jordan Vogt-Roberts', cast: ['Tom Hiddleston', 'Samuel L. Jackson', 'Brie Larson'], t: ['boys', 'spectacle'] },
  'San Andreas':                        { src: 'shelf', r: null, d: 'Brad Peyton', cast: ['Dwayne Johnson', 'Carla Gugino', 'Alexandra Daddario'], t: ['boys', 'spectacle', 'action_no_feeling'] },
  'Greenland':                          { src: 'shelf', r: null, d: 'Ric Roman Waugh', cast: ['Gerard Butler', 'Morena Baccarin', 'Roger Dale Floyd'], t: ['boys', 'emotional_craft'] },
};

// the candidate pool · films with no rating yet, picked against the profile above.
// leans deeper cuts, the pre-1970 gap, and the world cinema gap the ratings expose.
// hook is one line, written to be useful at 1am, not to sell.
export const POOL = [
  // adam driver, the stated favourite
  { title: 'Paterson', year: 2016, r: 118, d: 'Jim Jarmusch', cast: ['Adam Driver'], t: ['hangout', 'emotional_craft'], hook: 'a bus driver writes poems on his lunch break. that is the whole plot.' },
  { title: 'Frances Ha', year: 2012, r: 86, d: 'Noah Baumbach', cast: ['Adam Driver'], t: ['hangout', 'emotional_craft'], hook: 'black and white new york, a dancer who is not making it, and it stays funny.' },
  { title: 'Marriage Story', year: 2019, r: 137, d: 'Noah Baumbach', cast: ['Adam Driver'], t: ['emotional_craft'], hook: 'a divorce written so both sides are right. driver sings once.' },

  // soderbergh, past the ocean's films
  { title: 'Out of Sight', year: 1998, r: 123, d: 'Steven Soderbergh', t: ['heist', 'smart_dry', 'ensemble'], hook: 'the elmore leonard one. a bank robber and a marshal, stuck in a car boot.' },
  { title: 'The Limey', year: 1999, r: 89, d: 'Steven Soderbergh', t: ['smart_dry'], hook: 'terence stamp walks into los angeles to ask who killed his daughter. cut like a memory.' },
  { title: 'No Sudden Move', year: 2021, r: 115, d: 'Steven Soderbergh', t: ['heist', 'ensemble', 'smart_dry'], hook: '1954 detroit, a simple job, everyone lying. the cast is deep.' },
  { title: 'Kimi', year: 2022, r: 89, d: 'Steven Soderbergh', t: ['smart_dry'], hook: 'ninety minutes. a shut-in hears a crime through a smart speaker.' },

  // linklater, past dazed
  { title: 'Before Sunset', year: 2004, r: 80, d: 'Richard Linklater', t: ['emotional_craft', 'hangout', 'sequel'], hook: 'nine years after before sunrise, one walk through paris, real time.' },
  { title: 'Before Midnight', year: 2013, r: 109, d: 'Richard Linklater', t: ['emotional_craft', 'sequel'], hook: 'the third one, and the hardest. greece, and one long argument.' },
  { title: 'Boyhood', year: 2014, r: 165, d: 'Richard Linklater', t: ['emotional_craft'], hook: 'shot over twelve years with the same boy. long night, big payoff.' },
  { title: 'Bernie', year: 2011, r: 99, d: 'Richard Linklater', t: ['smart_dry'], hook: 'a true small-town murder told half as a documentary. jack black, playing it straight.' },
  { title: 'School of Rock', year: 2003, r: 109, d: 'Richard Linklater', t: ['comfort', 'hangout'], hook: 'the linklater one nobody credits to linklater.' },

  // mcdonagh brothers
  { title: 'The Banshees of Inisherin', year: 2022, r: 114, d: 'Martin McDonagh', t: ['smart_dry', 'emotional_craft'], hook: 'in bruges pair, back on an island, one of them stops speaking to the other.' },
  { title: 'Calvary', year: 2014, r: 102, d: 'John Michael McDonagh', t: ['smart_dry', 'emotional_craft'], hook: 'brendan gleeson as a good priest given one week to live. funnier than it sounds.' },

  // iannucci and the british bench
  { title: 'In the Loop', year: 2009, r: 106, d: 'Armando Iannucci', t: ['smart_dry', 'farce', 'ensemble'], hook: 'the death of stalin writer, aimed at the iraq war. the swearing is the craft.' },
  { title: 'Monty Python and the Holy Grail', year: 1975, r: 91, d: 'Terry Gilliam, Terry Jones', cast: ['John Cleese'], t: ['farce', 'comfort'], hook: 'the cleese bench at full strength. ninety-one minutes.' },
  { title: 'Life of Brian', year: 1979, r: 94, d: 'Terry Jones', cast: ['John Cleese'], t: ['farce', 'smart_dry'], hook: 'the tighter python film. one story, held all the way through.' },
  { title: 'Withnail and I', year: 1987, r: 107, d: 'Bruce Robinson', t: ['hangout', 'smart_dry'], hook: 'two out-of-work actors go to the country by mistake. the lines get quoted for life.' },
  { title: 'Kind Hearts and Coronets', year: 1949, r: 106, d: 'Robert Hamer', t: ['farce', 'smart_dry'], hook: 'alec guinness plays eight relatives, all being murdered by the same man.' },
  { title: 'Four Lions', year: 2010, r: 97, d: 'Chris Morris', t: ['farce', 'smart_dry'], hook: 'four incompetent men plan a bombing. the joke is the incompetence, never the target.' },
  { title: 'Submarine', year: 2010, r: 97, d: 'Richard Ayoade', t: ['smart_dry', 'emotional_craft'], hook: 'a welsh teenager narrating his own life badly. ayoade directing.' },
  { title: 'Attack the Block', year: 2011, r: 88, d: 'Joe Cornish', t: ['hangout', 'smart_dry'], hook: 'a south london estate against an alien invasion. eighty-eight minutes, no fat.' },
  { title: 'Paddington 2', year: 2017, r: 103, d: 'Paul King', t: ['comfort', 'farce', 'sequel'], hook: 'the prison bakery sequence alone. hugh grant is the villain.' },

  // spike lee
  { title: 'Do the Right Thing', year: 1989, r: 120, d: 'Spike Lee', t: ['hangout', 'ensemble', 'emotional_craft'], hook: 'one block, one hot day. it is a hangout film until it is not.' },
  { title: '25th Hour', year: 2002, r: 135, d: 'Spike Lee', t: ['emotional_craft'], hook: 'a dealer has one day left before prison. edward norton, post-9/11 new york.' },
  { title: 'Malcolm X', year: 1992, r: 202, d: 'Spike Lee', t: ['emotional_craft'], hook: 'washington carries three hours and twenty. a cinema-scale film on a tv night.' },

  // spielberg, the early and the odd
  { title: 'Jaws', year: 1975, r: 124, d: 'Steven Spielberg', t: ['spectacle', 'ensemble'], hook: 'the second half is three men on a boat, which is the good half.' },
  { title: 'Close Encounters of the Third Kind', year: 1977, r: 135, d: 'Steven Spielberg', t: ['big_scifi', 'spectacle'], hook: 'the arrival ancestor. wonder played straight, no threat.' },
  { title: 'Munich', year: 2005, r: 164, d: 'Steven Spielberg', t: ['emotional_craft'], hook: 'the coldest film he made, and it argues with itself the whole way.' },
  { title: 'The Fabelmans', year: 2022, r: 151, d: 'Steven Spielberg', t: ['emotional_craft'], hook: 'spielberg on his own family, and on why he started filming things.' },
  { title: 'Duel', year: 1971, r: 90, d: 'Steven Spielberg', t: [], hook: 'his first. a man, a car, a truck that will not stop. ninety minutes.' },

  // edgar wright, past the cornetto three
  { title: 'Scott Pilgrim vs. the World', year: 2010, r: 112, d: 'Edgar Wright', t: ['spectacle', 'farce'], hook: 'every cut is a joke. built like a game, paced like one too.' },
  { title: 'The Sparks Brothers', year: 2021, r: 140, d: 'Edgar Wright', t: ['hangout'], hook: 'wright on two brothers who made fifty years of records nobody bought.' },

  // taika
  { title: 'Boy', year: 2010, r: 87, d: 'Taika Waititi', t: ['emotional_craft', 'hangout'], hook: 'before wilderpeople. a kid in 1984 new zealand meets his useless father.' },
  { title: 'Jojo Rabbit', year: 2019, r: 108, d: 'Taika Waititi', t: ['farce', 'emotional_craft'], hook: 'waititi plays imaginary hitler. it turns serious and earns it.' },

  // coens, the deep bench
  { title: 'Inside Llewyn Davis', year: 2013, r: 104, d: 'Joel Coen, Ethan Coen', t: ['emotional_craft', 'hangout'], hook: 'a folk singer, one bad week, a cat. the songs are performed live.' },
  { title: "Miller's Crossing", year: 1990, r: 115, d: 'Joel Coen, Ethan Coen', t: ['smart_dry', 'ensemble'], hook: 'gangster film where the dialogue is the plot. every line is doing work.' },
  { title: 'Raising Arizona', year: 1987, r: 94, d: 'Joel Coen, Ethan Coen', t: ['farce'], hook: 'the coens at cartoon speed. nicolas cage steals a baby.' },
  { title: 'O Brother, Where Art Thou?', year: 2000, r: 107, d: 'Joel Coen, Ethan Coen', t: ['hangout', 'farce', 'ensemble'], hook: 'three convicts, the odyssey, and a soundtrack that outsold the film.' },
  { title: 'True Grit', year: 2010, r: 110, d: 'Joel Coen, Ethan Coen', t: ['smart_dry', 'ensemble'], hook: 'a fourteen-year-old hires a drunk marshal. the speech rhythm is the point.' },

  // big-feeling sci-fi, the apex lane
  { title: 'Children of Men', year: 2006, r: 109, d: 'Alfonso Cuaron', t: ['big_scifi', 'spectacle'], hook: 'two long takes people still argue about. hope written as the hardest thing.' },
  { title: 'Gattaca', year: 1997, r: 106, d: 'Andrew Niccol', t: ['big_scifi', 'emotional_craft'], hook: 'quiet, small, one idea followed all the way down.' },
  { title: 'Moon', year: 2009, r: 97, d: 'Duncan Jones', t: ['big_scifi', 'emotional_craft'], hook: 'the source code director, first film, one actor, one station.' },
  { title: 'Ex Machina', year: 2014, r: 108, d: 'Alex Garland', t: ['big_scifi', 'smart_dry'], hook: 'three people in a house. the dance scene is the whole film in one shot.' },
  { title: 'Annihilation', year: 2018, r: 115, d: 'Alex Garland', t: ['big_scifi', 'spectacle'], hook: 'the last twenty minutes are the reason. wants a good screen.' },
  { title: 'Contact', year: 1997, r: 150, d: 'Robert Zemeckis', t: ['big_scifi', 'emotional_craft'], hook: 'the other arrival ancestor. a scientist waits her whole life for one signal.' },
  { title: 'District 9', year: 2009, r: 112, d: 'Neill Blomkamp', t: ['big_scifi', 'spectacle'], hook: 'johannesburg, aliens as refugees, shot like news footage.' },
  { title: '2001: A Space Odyssey', year: 1968, r: 149, d: 'Stanley Kubrick', t: ['big_scifi', 'spectacle'], hook: 'the one every other big sci-fi is answering. not a laptop film.' },
  { title: 'Coherence', year: 2013, r: 89, d: 'James Ward Byrkit', t: ['big_scifi', 'smart_dry'], hook: 'a dinner party and a comet. shot in a house for nothing.' },
  { title: 'Primer', year: 2004, r: 77, d: 'Shane Carruth', t: ['big_scifi', 'smart_dry'], hook: 'seventy-seven minutes and you will need the second watch. made for $7,000.' },

  // animation past the pixar and ghibli headlines
  { title: 'Princess Mononoke', year: 1997, r: 134, d: 'Hayao Miyazaki', t: ['elite_animation', 'spectacle'], hook: 'the angry miyazaki. nobody in it is fully right.' },
  { title: 'My Neighbor Totoro', year: 1988, r: 86, d: 'Hayao Miyazaki', t: ['elite_animation', 'comfort'], hook: 'eighty-six minutes with no villain at all.' },
  { title: 'The Boy and the Heron', year: 2023, r: 124, d: 'Hayao Miyazaki', t: ['elite_animation', 'emotional_craft'], hook: 'his last one, and the strangest. wartime japan, then not.' },
  { title: 'The Iron Giant', year: 1999, r: 86, d: 'Brad Bird', t: ['elite_animation', 'emotional_craft'], hook: 'the ratatouille director before pixar. the ending lands hard.' },
  { title: 'Wolfwalkers', year: 2020, r: 103, d: 'Tomm Moore, Ross Stewart', t: ['elite_animation', 'emotional_craft'], hook: 'irish hand-drawn. the line work changes when the wolves see.' },
  { title: 'Kubo and the Two Strings', year: 2016, r: 101, d: 'Travis Knight', t: ['elite_animation', 'spectacle'], hook: 'stop motion at a scale that should not be possible.' },
  { title: 'Paprika', year: 2006, r: 90, d: 'Satoshi Kon', t: ['elite_animation', 'big_scifi'], hook: 'inception, four years earlier, and looser.' },
  { title: 'Robot Dreams', year: 2023, r: 102, d: 'Pablo Berger', t: ['elite_animation', 'emotional_craft'], hook: 'no dialogue at all. a dog and a robot in 1980s new york.' },
  { title: 'Ernest & Celestine', year: 2012, r: 79, d: 'Stephane Aubier, Vincent Patar, Benjamin Renner', t: ['elite_animation', 'comfort'], hook: 'watercolour, seventy-nine minutes, a bear and a mouse.' },
  { title: 'The Tale of the Princess Kaguya', year: 2013, r: 137, d: 'Isao Takahata', t: ['elite_animation', 'emotional_craft'], hook: 'ghibli drawn in charcoal and brush. slow, then devastating.' },

  // hangout and vibe
  { title: 'Almost Famous', year: 2000, r: 122, d: 'Cameron Crowe', t: ['hangout', 'emotional_craft'], hook: 'a fifteen-year-old on tour with a band. the bus singalong.' },
  { title: 'American Graffiti', year: 1973, r: 110, d: 'George Lucas', t: ['hangout'], hook: 'the film dazed and confused is answering. one night, cars, radio.' },
  { title: 'Y tu mama tambien', year: 2001, r: 106, d: 'Alfonso Cuaron', t: ['hangout', 'emotional_craft'], hook: 'a road trip that keeps stopping to tell you what happens to everyone later.' },
  { title: 'Booksmart', year: 2019, r: 102, d: 'Olivia Wilde', t: ['hangout', 'farce'], hook: 'superbad, with the friendship taken seriously.' },
  { title: 'Swingers', year: 1996, r: 96, d: 'Doug Liman', t: ['hangout', 'smart_dry'], hook: 'the edge of tomorrow director, first film, no budget. answering machine scene.' },
  { title: 'Sing Street', year: 2016, r: 106, d: 'John Carney', t: ['emotional_craft', 'comfort'], hook: 'dublin 1985, a boy starts a band to impress a girl. the songs are good.' },
  { title: 'Once', year: 2007, r: 86, d: 'John Carney', t: ['emotional_craft'], hook: 'two musicians, one week, no romance plot machinery. eighty-six minutes.' },

  // emotional craft
  { title: 'Eternal Sunshine of the Spotless Mind', year: 2004, r: 108, d: 'Michel Gondry', t: ['emotional_craft', 'big_scifi'], hook: 'the memory-erasing one, built practically, not with effects.' },
  { title: 'Lost in Translation', year: 2003, r: 102, d: 'Sofia Coppola', t: ['emotional_craft', 'hangout'], hook: 'two people awake in a tokyo hotel. almost nothing happens.' },
  { title: 'Aftersun', year: 2022, r: 102, d: 'Charlotte Wells', t: ['emotional_craft'], hook: 'a holiday video, remembered by the daughter. it works on you afterwards.' },
  { title: 'Past Lives', year: 2023, r: 105, d: 'Celine Song', t: ['emotional_craft'], hook: 'before sunrise, stretched over twenty-four years and two countries.' },
  { title: 'The Farewell', year: 2019, r: 100, d: 'Lulu Wang', t: ['emotional_craft'], hook: 'a family hides a diagnosis from the grandmother. funny, then not.' },
  { title: 'Perfect Days', year: 2023, r: 124, d: 'Wim Wenders', t: ['emotional_craft', 'hangout'], hook: 'a tokyo toilet cleaner, the same routine daily, and it holds you.' },
  { title: 'Hell or High Water', year: 2016, r: 102, d: 'David Mackenzie', t: ['emotional_craft', 'ensemble'], hook: 'two brothers rob the bank that is taking their land. warm, for a crime film.' },

  // the world cinema gap
  { title: 'Memories of Murder', year: 2003, r: 132, d: 'Bong Joon-ho', t: ['smart_dry', 'grim_no_warmth'], hook: 'the parasite director on a real unsolved case. the last shot.' },
  { title: 'The Handmaiden', year: 2016, r: 145, d: 'Park Chan-wook', t: ['heist', 'spectacle'], hook: 'a con told three times, each time it changes. built like a watch.' },
  { title: 'Drive My Car', year: 2021, r: 179, d: 'Ryusuke Hamaguchi', t: ['emotional_craft'], hook: 'three hours, mostly two people in a car. the opening credits arrive at minute forty.' },
  { title: 'Shoplifters', year: 2018, r: 121, d: 'Hirokazu Kore-eda', t: ['emotional_craft', 'ensemble'], hook: 'a made-up family that works better than a real one, until it is tested.' },
  { title: 'City of God', year: 2002, r: 130, d: 'Fernando Meirelles, Katia Lund', t: ['ensemble', 'spectacle'], hook: 'rio, told through a boy with a camera. the pace never drops.' },
  { title: 'Amelie', year: 2001, r: 122, d: 'Jean-Pierre Jeunet', t: ['comfort', 'emotional_craft'], hook: 'paris as a toy box. a woman fixes strangers instead of her own life.' },
  { title: 'Tampopo', year: 1985, r: 114, d: 'Juzo Itami', t: ['farce', 'hangout', 'comfort'], hook: 'a ramen western. a serious plot interrupted by food sketches.' },
  { title: 'RRR', year: 2022, r: 187, d: 'S. S. Rajamouli', t: ['spectacle', 'ensemble'], hook: 'three hours, no restraint anywhere. wants the biggest screen you have.' },
  { title: 'Kumbalangi Nights', year: 2019, r: 135, d: 'Madhu C. Narayanan', t: ['hangout', 'emotional_craft'], hook: 'four brothers in a kerala backwater house. the villain is a respectable man.', lang: 'malayalam', start: true },
  { title: 'Jaane Bhi Do Yaaro', year: 1983, r: null, d: 'Kundan Shah', t: ['farce', 'smart_dry', 'ensemble'], hook: 'two photographers against bombay corruption. the mahabharata scene is legend.' },
  { title: 'Masaan', year: 2015, r: 109, d: 'Neeraj Ghaywan', t: ['emotional_craft'], hook: 'two stories on the varanasi ghats. quiet, and it does not console you.' },
  { title: 'Super Deluxe', year: 2019, r: null, d: 'Thiagarajan Kumararaja', t: ['ensemble', 'meta_story_first'], hook: 'four tamil stories that should not connect, and then do.' },

  // the pre-1970 gap, which the ratings show is total
  { title: 'Some Like It Hot', year: 1959, r: 121, d: 'Billy Wilder', t: ['farce', 'ensemble'], hook: 'the farce timing everything since is measured against.' },
  { title: 'The Apartment', year: 1960, r: 125, d: 'Billy Wilder', t: ['emotional_craft', 'smart_dry'], hook: 'a man lends his flat to his bosses. it turns into the saddest comedy on the list.' },
  { title: 'North by Northwest', year: 1959, r: 136, d: 'Alfred Hitchcock', t: ['smart_dry', 'spectacle'], hook: 'the wrong-man chase every chase film copies. cary grant never sweats.' },
  { title: 'Rear Window', year: 1954, r: 112, d: 'Alfred Hitchcock', t: ['smart_dry'], hook: 'one room, one window. the whole film is watching.' },
  { title: '12 Angry Men', year: 1957, r: 96, d: 'Sidney Lumet', t: ['ensemble', 'smart_dry'], hook: 'twelve men, one room, ninety-six minutes. no scene wasted.' },
  { title: 'His Girl Friday', year: 1940, r: 92, d: 'Howard Hawks', t: ['farce', 'smart_dry'], hook: 'the fastest dialogue ever filmed. subtitles are not cheating.' },
  { title: 'The Third Man', year: 1949, r: 104, d: 'Carol Reed', t: ['smart_dry'], hook: 'post-war vienna, a zither score, and orson welles arriving late.' },
  { title: 'Seven Samurai', year: 1954, r: 207, d: 'Akira Kurosawa', t: ['ensemble', 'spectacle'], hook: 'three and a half hours, and the source of every team-assembly scene since.' },
  { title: 'Chinatown', year: 1974, r: 130, d: 'Roman Polanski', t: ['smart_dry', 'grim_no_warmth'], hook: 'the screenplay people teach from. the ending is the reason.' },
  { title: 'The Conversation', year: 1974, r: 113, d: 'Francis Ford Coppola', t: ['smart_dry'], hook: 'a surveillance man hears one sentence and cannot let it go.' },
  { title: 'Dog Day Afternoon', year: 1975, r: 125, d: 'Sidney Lumet', t: ['ensemble', 'heist'], hook: 'a real bank robbery that went wrong in public, all afternoon.' },
  { title: 'All the President\'s Men', year: 1976, r: 138, d: 'Alan J. Pakula', t: ['smart_dry', 'ensemble'], hook: 'two reporters on the phone for two hours, and it is tense throughout.' },
  { title: 'Network', year: 1976, r: 121, d: 'Sidney Lumet', t: ['smart_dry'], hook: 'a 1976 film about television that reads as a 2026 film about feeds.' },
  { title: 'Butch Cassidy and the Sundance Kid', year: 1969, r: 110, d: 'George Roy Hill', t: ['hangout', 'ensemble', 'comfort'], hook: 'the sting director, same pair, looser. mostly two men talking while running.' },
  { title: 'Cool Hand Luke', year: 1967, r: 127, d: 'Stuart Rosenberg', t: ['ensemble'], hook: 'newman refusing to break, for two hours, on a chain gang.' },
  { title: 'The Great Escape', year: 1963, r: 172, d: 'John Sturges', t: ['ensemble', 'heist', 'comfort'], hook: 'a tunnel, a cast of thirty, and the whistled theme.' },
  { title: "Singin' in the Rain", year: 1952, r: 103, d: 'Gene Kelly, Stanley Donen', t: ['comfort', 'emotional_craft'], hook: 'a musical about films breaking when sound arrived. and it is funny.' },
  { title: 'Rififi', year: 1955, r: 118, d: 'Jules Dassin', t: ['heist'], hook: 'the heist itself runs half an hour with no words and no music.' },
  { title: 'Widows', year: 2018, r: 129, d: 'Steve McQueen', t: ['heist', 'ensemble'], hook: 'the widows finish the job that killed their husbands. chicago politics underneath.' },

  // the boys shelf · nevil's own category. his examples were pacific rim, transformers,
  // heat, fast & furious, godzilla and hot fuzz. heat and hot fuzz are already rated.
  { title: 'Pacific Rim', year: 2013, r: 131, d: 'Guillermo del Toro', t: ['boys', 'spectacle'], hook: 'giant robots punch giant monsters, and del toro plays it completely straight.' },
  { title: 'Godzilla', year: 2014, r: 123, d: 'Gareth Edwards', t: ['boys', 'spectacle'], hook: 'holds the monster back for an hour. the halo jump shot is the one people remember.' },
  { title: 'Godzilla Minus One', year: 2023, r: 125, d: 'Takashi Yamazaki', t: ['boys', 'spectacle', 'emotional_craft'], hook: 'post-war japan, and the human story is the good half. made for very little money.' },
  { title: 'Transformers', year: 2007, r: 144, d: 'Michael Bay', t: ['boys', 'spectacle', 'action_no_feeling'], hook: 'the first one, before the sequels lost the plot. bay at full volume.' },
  { title: 'Fast Five', year: 2011, r: 130, d: 'Justin Lin', t: ['boys', 'spectacle', 'ensemble', 'heist', 'sequel'], hook: 'the one where the series became a heist franchise. a bank vault dragged through rio.' },
  { title: 'Predator', year: 1987, r: 107, d: 'John McTiernan', t: ['boys', 'spectacle'], hook: 'the die hard director, a jungle, and a squad that gets picked off one at a time.' },
  { title: 'Aliens', year: 1986, r: 137, d: 'James Cameron', t: ['boys', 'spectacle', 'ensemble'], hook: 'cameron turns a horror film into a war film. the marines are the cast.' },
  { title: 'Terminator 2: Judgment Day', year: 1991, r: 137, d: 'James Cameron', t: ['boys', 'spectacle', 'big_scifi', 'sequel'], hook: 'the sequel that beat the original. practical effects that still hold up.' },
  { title: 'RoboCop', year: 1987, r: 102, d: 'Paul Verhoeven', t: ['boys', 'big_scifi', 'meta_story_first'], hook: 'a satire wearing an action film. the adverts between scenes are the joke.' },
  { title: 'Starship Troopers', year: 1997, r: 129, d: 'Paul Verhoeven', t: ['boys', 'spectacle', 'meta_story_first'], hook: 'the same trick again, and half the audience still misses it.' },
  { title: 'The Fifth Element', year: 1997, r: 126, d: 'Luc Besson', t: ['boys', 'big_scifi', 'spectacle'], hook: 'nothing else looks like it. gaultier did the costumes.' },
  { title: 'Point Break', year: 1991, r: 122, d: 'Kathryn Bigelow', t: ['boys', 'hangout'], hook: 'surfing bank robbers. keanu shoots into the air out of feelings.' },
  { title: 'The Rock', year: 1996, r: 136, d: 'Michael Bay', t: ['boys', 'spectacle'], hook: 'connery and cage on alcatraz. the one bay film that is actually tight.' },
  { title: 'Face/Off', year: 1997, r: 138, d: 'John Woo', t: ['boys', 'spectacle'], hook: 'travolta and cage swap faces and then each play the other. absurd on purpose.' },
  { title: 'Speed', year: 1994, r: 116, d: 'Jan de Bont', t: ['boys', 'spectacle'], hook: 'one idea, executed for two hours without cheating.' },
  { title: 'Lethal Weapon', year: 1987, r: 110, d: 'Richard Donner', t: ['boys', 'ensemble'], hook: 'the buddy cop template. shane black wrote it at twenty-two.' },
  { title: 'Dredd', year: 2012, r: 95, d: 'Pete Travis', t: ['boys', 'spectacle'], hook: 'one tower block, ninety-five minutes, no jokes about the helmet.' },
  { title: 'The Raid', year: 2011, r: 101, d: 'Gareth Evans', t: ['boys', 'spectacle', 'action_no_feeling'], hook: 'the fights are the plot. indonesian, and relentless.' },
  { title: 'John Wick', year: 2014, r: 101, d: 'Chad Stahelski', t: ['boys', 'spectacle'], hook: 'stuntmen directing. the world-building is done in throwaway lines.' },
  { title: 'Kingsman: The Secret Service', year: 2014, r: 129, d: 'Matthew Vaughn', t: ['boys', 'farce', 'spectacle'], hook: 'a spy farce with one long take in a church that people argue about.' },
  { title: '21 Jump Street', year: 2012, r: 109, d: 'Phil Lord, Christopher Miller', t: ['boys', 'farce', 'broad_comedy'], hook: 'the spider-verse writers, doing a reboot joke as an actual reboot.' },
  { title: 'Tropic Thunder', year: 2008, r: 107, d: 'Ben Stiller', t: ['boys', 'farce', 'ensemble', 'meta_story_first'], hook: 'actors making a war film get dropped into a real one. cruise is unrecognisable.' },
  { title: 'Ronin', year: 1998, r: 121, d: 'John Frankenheimer', t: ['boys', 'heist', 'ensemble'], hook: 'the car chases are real cars. nobody trusts anybody.' },
  { title: 'Master and Commander: The Far Side of the World', year: 2003, r: 138, d: 'Peter Weir', t: ['boys', 'ensemble', 'spectacle'], hook: 'a ship, a crew, and a captain. the friendship is the point.' },
  { title: 'Warrior', year: 2011, r: 140, d: "Gavin O'Connor", t: ['boys', 'emotional_craft'], hook: 'two brothers end up in the same cage fighting tournament. it earns the ending.' }
];

// the watched tv set · titles nevil has watched that are not movies.
// they are here for the map only. the tv gate in the engine keeps every one of them
// out of a movie night, so adding them cannot change a pick.
// arrested development, fawlty towers and andor already sit in the ratings above.
// owed · the years of these specials are not typed in. nevil fills them or leaves them.
export const TV_SET = [
  { title: 'Top Gear Botswana Special', tv: true, t: ['hangout', 'comfort', 'boys'], hook: 'three friends buy cheap cars, cross botswana, and cannot give them up at the end.' },
  { title: 'Top Gear Vietnam Special', tv: true, t: ['hangout', 'comfort', 'boys'], hook: 'the length of vietnam on motorbikes nobody wanted to ride.' },
  { title: 'Top Gear Bolivia Special', tv: true, t: ['hangout', 'comfort', 'boys'], hook: 'the jungle, the death road, and three men who are out of their depth.' },
  { title: 'Top Gear India Special', tv: true, t: ['hangout', 'comfort', 'boys'], hook: 'a trade mission that nobody asked for, driven badly across india.' },
  { title: 'Top Gear Patagonia Special', tv: true, t: ['hangout', 'comfort', 'boys'], hook: 'the last long one. the road runs out and the mood turns.' }
];

// critics · hand-entered and deliberately short.
// four_stars is roger ebert's published rating. great_movie is his great movies list.
// dargis is a new york times critic's pick by manohla dargis.
// owed · this table needs a proper pass against rogerebert.com before it carries real weight.
export const CRITICS = {
  'Do the Right Thing':       { four_stars: true, great_movie: true },
  'Goodfellas':               { four_stars: true, great_movie: true },
  'Fargo':                    { four_stars: true },
  'Pulp Fiction':             { four_stars: true },
  'Raiders of the Lost Ark':  { four_stars: true, great_movie: true },
  'E.T. the Extra-Terrestrial': { four_stars: true, great_movie: true },
  'The Dark Knight':          { four_stars: true },
  'Spirited Away':            { four_stars: true, great_movie: true },
  'Up':                       { four_stars: true },
  'Ratatouille':              { four_stars: true },
  'Chinatown':                { great_movie: true },
  'The Third Man':            { great_movie: true },
  'Seven Samurai':            { great_movie: true },
  'Some Like It Hot':         { great_movie: true },
  'The Apartment':            { great_movie: true },
  '2001: A Space Odyssey':    { great_movie: true },
  'The Conversation':         { great_movie: true },
  'Network':                  { great_movie: true },
  '12 Angry Men':             { great_movie: true },
  'Jaws':                     { great_movie: true }
};

// the "owed" note the app shows wherever seeded metadata is used.
export const METADATA_NOTE = 'runtimes and credits were typed by hand, not pulled from a database. check anything you plan to lean on.';

// the channel's starting roster, ruled 30 sep 2026 (FL-31). a starting state, not
// a commitment: the solver takes it from here. at is the episodes watched in the
// season. west wing is at 10, read from the vault's "s1e10" the way the listings
// brief of 28 sep 2026 drew it (its next episode is 11). the bureau was started
// and loved, and how far in is owed, so its at is null until he types it.
export const TV_ROSTER = [
  { name: 'the west wing', kind: 'seasonal', season: 1, at: 10 },
  { name: 'the sopranos',  kind: 'seasonal', season: 1, at: 0 },
  { name: 'cheers',        kind: 'strip',    season: 1, at: 0 },
  { name: 'planet earth',  kind: 'weekly',   season: 1, at: 0 },
  { name: 'the bureau',    kind: 'float',    season: 1, at: null }
];
