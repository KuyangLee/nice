"""
Configuration file for Praise & Complaints extraction patterns
Separate file to keep api.py clean and maintainable
Includes English, Tagalog, and Taglish phrases
"""

# Praise patterns - what customers love
PRAISE_PATTERNS = {
    'battery_life': {
        'keywords': ['battery', 'charge', 'charging', 'power', 'lasts', 'life', 'baterya', 'tatagal'],
        'positive_contexts': [
            # English
            'long battery life',
            'battery lasts long',
            'excellent battery',
            'great battery life',
            'battery life is amazing',
            'battery lasts days',
            'battery lasts weeks',
            'never need to charge',
            'rarely charge',
            'holds charge well',
            # Tagalog
            'matagal ang battery',
            'matagal baterya',
            'tagal ng battery',
            'hindi madalas mag charge',
            'taos linggo ang battery',
            'ilang araw ang battery',
            # Taglish
            'tagal ng battery life',
            'sobrang tagal ng battery',
            'grabe tagal ng battery',
            'ang taas ng battery life'
        ],
        'label': 'Long battery life'
    },
    'silent_operation': {
        'keywords': ['silent', 'quiet', 'noise', 'click', 'sound', 'tahimik', 'ingay'],
        'positive_contexts': [
            # English
            'very silent',
            'extremely quiet',
            'silent clicks',
            'quiet operation',
            'no noise',
            'barely audible',
            'whisper quiet',
            'noiseless',
            'smooth and quiet',
            # Tagalog
            'napaka tahimik',
            'sobrang tahimik',
            'walang ingay',
            'hindi maingay',
            'tahimik lang',
            # Taglish
            'tahimik ang click',
            'silent yung click',
            'walang ingay pag click',
            'smooth and tahimik'
        ],
        'label': 'Silent/quiet operation'
    },
    'fast_connection': {
        'keywords': ['connection', 'connect', 'bluetooth', 'wireless', 'pair', 'connectivity', 'koneksyon'],
        'positive_contexts': [
            # English
            'fast connection',
            'quick pairing',
            'instant connect',
            'stable connection',
            'reliable connection',
            'seamless connectivity',
            'easy to connect',
            'never disconnects',
            'strong connection',
            # Tagalog
            'mabilis mag connect',
            'mabilis ang koneksyon',
            'stable ang connection',
            'hindi nag didisconnect',
            'madali mag connect',
            # Taglish
            'ang bilis mag connect',
            'mabilis yung connection',
            'stable naman connection',
            'walang disconnect',
            'mabilis lang mag pair'
        ],
        'label': 'Fast/stable connection'
    },
    'comfortable': {
        'keywords': ['comfort', 'ergonomic', 'hand', 'grip', 'feel', 'hold', 'komportable', 'kamay'],
        'positive_contexts': [
            # English
            'very comfortable',
            'comfortable grip',
            'ergonomic design',
            'fits hand perfectly',
            'comfortable to hold',
            'great ergonomics',
            'no hand fatigue',
            'comfortable for long use',
            # Tagalog
            'komportable sa kamay',
            'hindi masakit sa kamay',
            'sakto sa kamay',
            'kasya sa kamay',
            'komportable gamitin',
            # Taglish
            'comfortable sa kamay',
            'sakto lang sa grip',
            'komportable hawakan',
            'perfect fit sa kamay'
        ],
        'label': 'Comfortable/ergonomic'
    },
    'precise_accurate': {
        'keywords': ['precise', 'accuracy', 'accurate', 'tracking', 'sensor', 'responsive', 'tumpak', 'eksakto'],
        'positive_contexts': [
            # English
            'very precise',
            'highly accurate',
            'excellent tracking',
            'accurate tracking',
            'precise movements',
            'smooth tracking',
            'responsive sensor',
            'pinpoint accuracy',
            # Tagalog
            'tumpak ang galaw',
            'eksakto ang sensor',
            'walang lag',
            'smooth ang galaw',
            # Taglish
            'accurate yung tracking',
            'precise ang movement',
            'walang lag ang sensor',
            'smooth lang galaw'
        ],
        'label': 'Precise/accurate tracking'
    },
    'premium_build': {
        'keywords': ['build', 'quality', 'material', 'solid', 'sturdy', 'durable', 'kalidad', 'matibay'],
        'positive_contexts': [
            # English
            'premium build',
            'solid build quality',
            'excellent build',
            'high quality materials',
            'feels premium',
            'sturdy construction',
            'well built',
            'durable design',
            # Tagalog
            'mataas ang kalidad',
            'matibay ang gawa',
            'solid ang build',
            'maganda ang kalidad',
            'maayos ang gawa',
            # Taglish
            'premium ang feel',
            'solid yung build',
            'matibay ang materials',
            'quality ang gawa'
        ],
        'label': 'Premium build quality'
    },
    'beautiful_design': {
        'keywords': ['design', 'look', 'aesthetic', 'beautiful', 'sleek', 'color', 'ganda', 'maganda'],
        'positive_contexts': [
            # English
            'beautiful design',
            'sleek design',
            'gorgeous look',
            'stunning aesthetics',
            'premium look',
            'elegant design',
            'love the design',
            'looks premium',
            # Tagalog
            'maganda ang design',
            'magandang tignan',
            'ganda ng kulay',
            'ganda ng hitsura',
            # Taglish
            'ang ganda ng design',
            'sleek yung look',
            'maganda tignan',
            'premium ang look'
        ],
        'label': 'Beautiful/sleek design'
    },
    'value_money': {
        'keywords': ['price', 'value', 'worth', 'money', 'affordable', 'presyo', 'sulit', 'mura'],
        'positive_contexts': [
            # English
            'great value',
            'worth the price',
            'excellent value',
            'good price',
            'affordable',
            'worth every penny',
            'best value',
            # Tagalog
            'sulit',
            'sulit na sulit',
            'sobrang sulit',
            'worth it',
            'sulit sa presyo',
            'mura lang',
            'okay na sa presyo',
            # Taglish
            'sulit yung price',
            'worth it yung binayad',
            'sulit na sulit',
            'affordable naman'
        ],
        'label': 'Great value for money'
    },
    'multi_device': {
        'keywords': ['device', 'switch', 'multiple', 'laptop', 'computer', 'tablet', 'gamit'],
        'positive_contexts': [
            # English
            'multi device',
            'switch between devices',
            'multiple devices',
            'easy switching',
            'works on multiple',
            'seamless switching',
            # Tagalog
            'pwede sa maraming device',
            'madali lumipat ng device',
            # Taglish
            'pwede sa multiple devices',
            'mabilis mag switch ng device',
            'madali mag switch'
        ],
        'label': 'Multi-device support'
    },
    'works_any_surface': {
        'keywords': ['surface', 'work', 'glass', 'table', 'desk', 'ibabaw', 'lamesa'],
        'positive_contexts': [
            # English
            'works on any surface',
            'works on glass',
            'no mousepad needed',
            'works everywhere',
            'works on all surfaces',
            # Tagalog
            'gumagana kahit saan',
            'gumagana sa kahit anong ibabaw',
            'hindi na kailangan mousepad',
            # Taglish
            'works kahit sa glass',
            'gumagana sa lahat ng surface',
            'walang need ng mousepad'
        ],
        'label': 'Works on any surface'
    }
}

# Complaint patterns - what customers dislike
COMPLAINT_PATTERNS = {
    'battery_short': {
        'keywords': ['battery', 'charge', 'power', 'drain', 'baterya'],
        'negative_contexts': [
            # English
            'short battery life',
            'battery drains fast',
            'battery dies quickly',
            'poor battery',
            'battery doesn\'t last',
            'constant charging',
            'replace battery often',
            'battery runs out',
            # Tagalog
            'mabilis maubos battery',
            'maikli battery life',
            'agad naubos battery',
            'lagi nag chacharge',
            'mabilis maubos baterya',
            # Taglish
            'mabilis drain ng battery',
            'lagi na lowbat',
            'puro charge na lang',
            'agad ubos battery'
        ],
        'label': 'Short battery life'
    },
    'too_loud': {
        'keywords': ['loud', 'noisy', 'click', 'sound', 'noise', 'maingay', 'ingay'],
        'negative_contexts': [
            # English
            'too loud',
            'loud clicks',
            'noisy',
            'annoying sound',
            'loud clicking',
            'clicks too loud',
            # Tagalog
            'maingay',
            'sobrang ingay',
            'napaka ingay',
            'nakakainis na ingay',
            'maingay ang click',
            # Taglish
            'sobrang ingay ng click',
            'loud yung click',
            'nakakainis ingay',
            'ang ingay pag click'
        ],
        'label': 'Loud/noisy clicks'
    },
    'connection_issues': {
        'keywords': ['connection', 'disconnect', 'lag', 'delay', 'drop', 'koneksyon'],
        'negative_contexts': [
            # English
            'connection drops',
            'keeps disconnecting',
            'unstable connection',
            'lag issues',
            'connection problems',
            'disconnects frequently',
            'poor connectivity',
            # Tagalog
            'laging nag didisconnect',
            'hindi stable connection',
            'may lag',
            'laging nahuhuli',
            'putol putol koneksyon',
            # Taglish
            'lagi nag dedisconnect',
            'may delay yung connection',
            'ang lag',
            'unstable connection',
            'laging putol'
        ],
        'label': 'Connection issues/drops'
    },
    'cheap_feeling': {
        'keywords': ['cheap', 'light', 'plastic', 'quality', 'flimsy', 'mura', 'magaan', 'kalidad'],
        'negative_contexts': [
            # English
            'feels cheap',
            'too light',
            'cheap plastic',
            'flimsy build',
            'poor quality',
            'cheap materials',
            'lightweight feel',
            # Tagalog
            'murang tignan',
            'mura ang dating',
            'sobrang gaan',
            'parang plastik lang',
            'mababang kalidad',
            # Taglish
            'cheap ang feel',
            'mukhang mura',
            'parang plastic lang',
            'poor quality'
        ],
        'label': 'Feels cheap/flimsy'
    },
    'uncomfortable': {
        'keywords': ['uncomfortable', 'small', 'big', 'hand', 'grip', 'kamay', 'masakit'],
        'negative_contexts': [
            # English
            'uncomfortable',
            'too small',
            'too big',
            'awkward grip',
            'hand fatigue',
            'cramped hand',
            'not ergonomic',
            # Tagalog
            'hindi komportable',
            'masakit sa kamay',
            'masikip sa kamay',
            'malaki masyado',
            'maliit masyado',
            'hindi kasya sa kamay',
            # Taglish
            'uncomfortable sa kamay',
            'masakit hawakan',
            'hindi comfortable',
            'awkward ang grip'
        ],
        'label': 'Uncomfortable to use'
    },
    'scroll_issues': {
        'keywords': ['scroll', 'wheel', 'scrolling', 'gulong'],
        'negative_contexts': [
            # English
            'scroll wheel issues',
            'scroll not smooth',
            'scroll wheel broken',
            'scrolling problems',
            'wheel doesn\'t work',
            # Tagalog
            'sira ang scroll',
            'hindi gumagana scroll',
            'problema sa scroll',
            # Taglish
            'may issue ang scroll',
            'hindi smooth scroll',
            'sira yung scroll wheel'
        ],
        'label': 'Scroll wheel issues'
    },
    'too_sensitive': {
        'keywords': ['sensitive', 'sensitivity', 'cursor', 'jumpy', 'gumagalaw'],
        'negative_contexts': [
            # English
            'too sensitive',
            'overly sensitive',
            'cursor jumps',
            'jumpy cursor',
            'hard to control',
            # Tagalog
            'sobrang sensitive',
            'kusang gumagalaw',
            'mahirap kontrolin',
            # Taglish
            'sobrang sensitive',
            'ang hirap kontrolin',
            'laging tumatalbog cursor'
        ],
        'label': 'Too sensitive/jumpy'
    },
    'software_issues': {
        'keywords': ['software', 'driver', 'app', 'program'],
        'negative_contexts': [
            # English
            'software problems',
            'driver issues',
            'app doesn\'t work',
            'software bugs',
            'driver problems',
            # Tagalog
            'may problema sa software',
            'hindi gumagana driver',
            # Taglish
            'may bug yung software',
            'hindi gumagana app',
            'problema sa driver'
        ],
        'label': 'Software/driver issues'
    },
    'durability': {
        'keywords': ['broke', 'broken', 'stop', 'stopped', 'working', 'month', 'week', 'sira', 'nasira'],
        'negative_contexts': [
            # English
            'broke after',
            'stopped working',
            'broke quickly',
            'not durable',
            'broke in months',
            'died after',
            # Tagalog
            'nasira agad',
            'hindi tumagal',
            'agad nasira',
            'sira na',
            'ilang buwan lang nasira',
            'hindi matibay',
            # Taglish
            'broke na after months',
            'nasira after weeks',
            'hindi durable',
            'agad nasira'
        ],
        'label': 'Durability issues'
    }
}