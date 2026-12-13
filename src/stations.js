// Alle SomaFM-Sender für das Ausklapp-Menü (Stand der Liste: somafm.com/listen, Dezember 2026).
// [Kennung, Name, Kurzbeschreibung]. Die Stream-Adresse entsteht aus der Kennung:
// https://ice5.somafm.com/<Kennung>-128-aac, als Ausweich-Server ice6.
// Die Server-Namen können sich ändern; aktuelle Adressen je Sender stehen auf
// https://somafm.com/<Kennung>/directstreamlinks.html
const SOMA_SERVERS = ['ice5', 'ice6']
const SOMA_START = 'tikitime'

const SOMA_STATIONS = [
  ['7soul', 'Seven Inch Soul', 'Vintage soul from 45 RPM records'],
  ['beatblender', 'Beat Blender', 'Late-night deep house and downtempo'],
  ['bootliquor', 'Boot Liquor', 'Americana and roots music'],
  ['bossa', 'Bossa Beyond', 'Bossa nova, samba and related rhythms'],
  ['brfm', 'Black Rock FM', 'Eclectic music from the Black Rock Desert'],
  ['chillits', 'Chillits Radio', 'Chill music'],
  ['christmas', 'Christmas Lounge', 'Holiday lounge tracks'],
  ['cliqhop', 'cliqhop idm', 'Blips, beeps and beats (IDM)'],
  ['covers', 'Covers', 'Cover songs by artists you don\'t expect'],
  ['darkzone', 'The Dark Zone', 'Darker side of deep ambient'],
  ['deepspaceone', 'Deep Space One', 'Deep ambient, experimental, space music'],
  ['defcon', 'DEF CON Radio', 'Music for hacking'],
  ['deptstore', 'Department Store Christmas', 'Vintage holiday elevator music'],
  ['digitalis', 'Digitalis', 'Digitally affected analog rock'],
  ['doomed', 'Doomed', 'Dark industrial and ambient'],
  ['dronezone', 'Drone Zone', 'Atmospheric textures, minimal beats'],
  ['dubstep', 'Dub Step Beyond', 'Dubstep, dub and deep bass'],
  ['dz2', 'Drone Zone 2', 'Eclectic take on atmospheric textures'],
  ['fluid', 'Fluid', 'Instrumental hip-hop, future soul, liquid trap'],
  ['folkfwd', 'Folk Forward', 'Indie folk and alt-folk'],
  ['groovesalad', 'Groove Salad', 'Chilled ambient and downtempo'],
  ['groovesalad2', 'Groove Salad 2', 'Alternate mix of ambient and downtempo'],
  ['gsclassic', 'Groove Salad Classic', 'Early 2000s Groove Salad'],
  ['illstreet', 'Illinois Street Lounge', 'Vintage exotica and bachelor-pad lounge'],
  ['indiepop', 'Indie Pop Rocks!', 'New and classic indie pop'],
  ['insound', 'The In-Sound', '1960s and 1970s European pop'],
  ['jollysoul', 'Jolly Ol\' Soul', 'Soulful holiday music'],
  ['live', 'SomaFM Live', 'Live events and rebroadcasts'],
  ['lush', 'Lush', 'Mellow female vocals with electronic touches'],
  ['metal', 'Metal Detector', 'Metal in many subgenres'],
  ['missioncontrol', 'Mission Control', 'NASA and space exploration'],
  ['n5md', 'n5MD Radio', 'Experimental ambient, modern composition, post-rock'],
  ['poptron', 'PopTron', 'Electropop and indie dance rock'],
  ['reggae', 'Heavyweight Reggae', 'Reggae, ska and rocksteady'],
  ['scanner', 'SF Police Scanner', 'San Francisco public safety feed'],
  ['secretagent', 'Secret Agent', 'Lounge soundtrack for spies and detectives'],
  ['seventies', 'Left Coast 70s', 'Mellow 1970s album rock'],
  ['sf1033', 'SF 10-33', 'Ambient music mixed with SF public safety radio'],
  ['sfinsf', 'SF in SF', 'Author readings: sci-fi, fantasy, horror'],
  ['sonicuniverse', 'Sonic Universe', 'Avant-garde takes on jazz'],
  ['spacestation', 'Space Station Soma', 'Spaced-out ambient and mid-tempo electronica'],
  ['specials', 'SomaFM Specials', 'Rotating special programming'],
  ['suburbsofgoa', 'Suburbs of Goa', 'Desi-influenced Asian world beats'],
  ['synphaera', 'Synphaera Radio', 'Modern electronic ambient and space music'],
  ['thetrip', 'The Trip', 'Progressive house and trance'],
  ['thistle', 'ThistleRadio', 'Celtic roots and related music'],
  ['tikitime', 'Tiki Time', 'Tiki and vintage island rhythms'],
  ['u80s', 'Underground 80s', 'Early 1980s UK synthpop and new wave'],
  ['vaporwaves', 'Vaporwaves', 'All vaporwave'],
  ['xmasinfrisko', 'Xmas in Frisko', 'Eclectic, irreverent holiday mix'],
  ['xmasrocks', 'Christmas Rocks!', 'Indie and alternative holiday music']
].sort((a, b) => a[1].localeCompare(b[1]))

// Adressen eines Senders: Haupt-Server zuerst, dann die Ausweich-Server
function somaStreams(id) {
  return SOMA_SERVERS.map(server => `https://${server}.somafm.com/${id}-128-aac`)
}
