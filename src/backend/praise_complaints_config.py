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
            'great quality',
            'good quality',
            'great quality mens underwear',
            'very good quality',
            'good quality of product',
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
            'very affordable',
            'affordable and great quality',
            'very affordable and great quality',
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
            'works on wood'
        ],
        'label': 'Works on any surface'
    },
    'great_design_size': {
        'keywords': ['cute', 'stylish', 'compact', 'maliit', 'maganda', 'light'],
        'positive_contexts': [
            'cute and stylish',
            'super maliit',
            'compact and light',
            'legit maganda',
            'maganda po product'
        ],
        'label': 'Great design / size'
    },
    'fast_delivery': {
        'keywords': ['arrived', 'time', 'deliver', 'fast', 'mabilis', 'dumating'],
        'positive_contexts': [
            'arrived on time',
            'fast delivery',
            'mabilis dumating',
            'agad dumating',
            'fast shipping'
        ],
        'label': 'Fast delivery'
    },
    'portability': {
        'keywords': ['travel', 'portable', 'dala', 'bitbit'],
        'positive_contexts': [
            'perfect for travel',
            'easy to carry',
            'madali dalhin',
            'highly portable'
        ],
        'label': 'Highly portable/Good for travel'
    },
    'skincare_effective': {
        'keywords': ['skin', 'clear', 'acne', 'glow', 'soft', 'pimple', 'kuti'],
        'positive_contexts': [
            'cleared my acne',
            'glowing skin',
            'skin feels soft',
            'nawala pimples ko',
            'kuminis mukha ko',
            'effective sa skin',
            'glass skin effect'
        ],
        'label': 'Effective skincare/Glowing skin'
    },
    'skincare_scent': {
        'keywords': ['smell', 'scent', 'fragrant', 'mabango', 'amoy'],
        'positive_contexts': [
            'smells really good',
            'mild scent',
            'mabango siya',
            'hindi masakit sa ilong',
            'ang bango ng amoy',
            'love the smell'
        ],
        'label': 'Pleasant scent/smell'
    },
    'makeup_longlasting': {
        'keywords': ['wear', 'last', 'smudge', 'hulas', 'sweat', 'stay'],
        'positive_contexts': [
            'sweatproof',
            'long lasting makeup',
            'hindi madali mahulas',
            'no smudging',
            'stays on all day',
            'transfer proof',
            'buo padin makeup ko'
        ],
        'label': 'Long-lasting/Smudge-proof'
    },
    'haircare_soft': {
        'keywords': ['hair', 'soft', 'comb', 'buhok', 'smooth', 'lambot'],
        'positive_contexts': [
            'hair feels soft',
            'easy to comb',
            'less hairfall',
            'lumambot buhok ko',
            'hindi na buhaghag',
            'smooth sa buhok',
            'shiny and soft'
        ],
        'label': 'Soft/Smooth hair care'
    },
    'apparel_fabric_praise': {
        'keywords': ['fabric', 'cloth', 'tela', 'cotton', 'soft', 'presko', 'lamig'],
        'positive_contexts': [
            'soft fabric',
            'breathable material',
            'malamig sa katawan',
            'presko suotin',
            'makapal ang tela',
            'high quality fabric',
            'hindi manipis'
        ],
        'label': 'Comfortable/High-quality fabric'
    },
    'apparel_fit_praise': {
        'keywords': ['fit', 'size', 'kasya', 'sakto', 'shape', 'tabas'],
        'positive_contexts': [
            'true to size',
            'perfect fit',
            'ganda ng tabas',
            'sakto lang sakin',
            'fits perfectly',
            'flattering shape',
            'hindi masikip'
        ],
        'label': 'Perfect fit/True to size'
    },
    'shoes_comfort': {
        'keywords': ['feet', 'walk', 'soft', 'bouncy', 'paa', 'lakad'],
        'positive_contexts': [
            'very soft on feet',
            'bouncy step',
            'hindi masakit sa paa',
            'comfortable to walk in',
            'ganda sa paa',
            'no blisters',
            'sarap ipanglakad'
        ],
        'label': 'Comfortable footwear'
    },
    'bag_spacious': {
        'keywords': ['space', 'room', 'pockets', 'spacious', 'luwang', 'gamit'],
        'positive_contexts': [
            'lots of pockets',
            'very spacious',
            'maluwang sa loob',
            'kasya maraming gamit',
            'roomy interior',
            'can fit a laptop',
            'daming mailalagay'
        ],
        'label': 'Spacious/Lots of pockets'
    },
    'jewelry_nontarnish': {
        'keywords': ['tarnish', 'fade', 'rust', 'itom', 'itim', 'kulay'],
        'positive_contexts': [
            'did not fade',
            'no tarnish',
            'hindi nangingitim',
            'hindi nag ffade ang kulay',
            'hypoallergenic',
            'kahit maligo di mangingitim',
            'stainless talaga'
        ],
        'label': 'Non-tarnish / Durable jewelry'
    },
    'food_tasty': {
        'keywords': ['taste', 'delicious', 'sarap', 'tamis', 'flavor'],
        'positive_contexts': [
            'very delicious',
            'tastes good',
            'ang sarap',
            'masarap siya',
            'sakto ang tamis',
            'yummy',
            'lasang premium'
        ],
        'label': 'Delicious/Great Taste'
    },
    'food_fresh': {
        'keywords': ['fresh', 'crispy', 'new', 'bago', 'lutong'],
        'positive_contexts': [
            'newly baked',
            'very fresh',
            'bago pa',
            'malutong',
            'crispy pa',
            'freshly packed',
            'long expiry date'
        ],
        'label': 'Fresh/Newly produced'
    },
    'home_easy_clean': {
        'keywords': ['clean', 'wash', 'wipe', 'linis', 'hugas', 'stick'],
        'positive_contexts': [
            'easy to wipe clean',
            'madali hugasan',
            'non stick surface',
            'hindi dumidikit',
            'easy to maintain',
            'madali linisin'
        ],
        'label': 'Easy to clean/Non-stick'
    },
    'home_space_saving': {
        'keywords': ['space', 'fit', 'compact', 'tipid', 'lugar'],
        'positive_contexts': [
            'fits well in corner',
            'space saver',
            'tipid sa space',
            'great for small rooms',
            'compact size',
            'hindi takaw space'
        ],
        'label': 'Space saving/Compact'
    },
    'kitchen_sharp': {
        'keywords': ['sharp', 'cut', 'blade', 'talim', 'hiwa'],
        'positive_contexts': [
            'very sharp',
            'madali humiwa',
            'ang talim',
            'cuts easily',
            'sharp blade',
            'smooth maghiwa'
        ],
        'label': 'Sharp blade/Cuts well'
    },
    'furniture_easy_assemble': {
        'keywords': ['assemble', 'setup', 'build', 'manual', 'kabit'],
        'positive_contexts': [
            'easy to assemble',
            'built in minutes',
            'madali i-setup',
            'madali ikabit',
            'clear instructions',
            'no tools needed',
            'very easy setup'
        ],
        'label': 'Easy to assemble/setup'
    },
    'appliance_energy_efficient': {
        'keywords': ['energy', 'power', 'electric', 'bill', 'kuryente', 'tipid', 'watt'],
        'positive_contexts': [
            'energy efficient',
            'tipid sa kuryente',
            'low wattage',
            'hindi malakas sa kuryente',
            'inverter type',
            'mababa consumption'
        ],
        'label': 'Energy efficient/Low consumption'
    },
    'pet_loves_it': {
        'keywords': ['dog', 'cat', 'pet', 'eat', 'play', 'love', 'alaga'],
        'positive_contexts': [
            'my dog loves it',
            'my cat loves it',
            'paborito ng alaga ko',
            'pets enjoy it',
            'kinakain lahat ng aso ko',
            'tuwang tuwa pusa ko'
        ],
        'label': 'Pet approved/Loves it'
    },
    'automotive_bright': {
        'keywords': ['light', 'bright', 'led', 'liwanag', 'clear'],
        'positive_contexts': [
            'super bright',
            'maliwanag',
            'clear visibility',
            'ang lakas ng ilaw',
            'bright LED',
            'malinaw sa kalsada'
        ],
        'label': 'Bright light/Clear visibility'
    },
    'seller_accommodating': {
        'keywords': ['seller', 'reply', 'chat', 'update', 'kind', 'mabait', 'kausap'],
        'positive_contexts': [
            'responsive seller',
            'accommodating seller',
            'very kind seller',
            'mabait si seller',
            'nag update with photos',
            'mabilis mag reply',
            'smooth transaction'
        ],
        'label': 'Accommodating/Responsive seller'
    },
    'packaging_secure': {
        'keywords': ['pack', 'wrap', 'bubble', 'box', 'secure', 'balot', 'safe'],
        'positive_contexts': [
            'well packed',
            'secure packaging',
            'thick bubble wrap',
            'safe na safe',
            'maayos ang balot',
            'no damage upon arrival',
            'balot na balot'
        ],
        'label': 'Secure packaging/Well packed'
    },
    'freebies_included': {
        'keywords': ['free', 'freebie', 'gift', 'dami', 'thank', 'salamat'],
        'positive_contexts': [
            'thanks for the freebie',
            'with freebies',
            'may kasamang freebie',
            'daming freebies',
            'unexpected gift',
            'may pa free'
        ],
        'label': 'Freebies included'
    },
    'bag_sturdy_zipper': {
        'keywords': ['zip', 'zipper', 'hardware', 'sturdy', 'smooth', 'heavy'],
        'positive_contexts': [
            'smooth zipper',
            'tough hardware',
            'hindi sirain zipper',
            'heavy duty',
            'smooth isara',
            'quality zippers'
        ],
        'label': 'Sturdy zippers/hardware'
    },
    'skincare_anti_aging': {
        'keywords': ['wrinkle', 'tight', 'glow', 'youth', 'age', 'banat'],
        'positive_contexts': [
            'reduced wrinkles',
            'tighter skin',
            'youthful glow',
            'banat ang mukha',
            'looks younger',
            'firm skin effect',
            'less fine lines'
        ],
        'label': 'Anti-aging/Firming effect'
    },
    'makeup_pigmented': {
        'keywords': ['pigment', 'color', 'bright', 'tint', 'konti'],
        'positive_contexts': [
            'super pigmented',
            'bright colors',
            'clear tint',
            'konti lang sapat na',
            'very opaque',
            'vibrant color',
            'isang pahid lang okay na'
        ],
        'label': 'Highly pigmented colors'
    },
    'haircare_dandruff': {
        'keywords': ['dandruff', 'flake', 'scalp', 'balakubak', 'soothe'],
        'positive_contexts': [
            'cleared dandruff',
            'no flakes',
            'nawala balakubak ko',
            'soothing scalp',
            'hindi na makati anit',
            'refreshing on scalp'
        ],
        'label': 'Anti-dandruff/Scalp care'
    },
    'shoes_lightweight': {
        'keywords': ['light', 'weight', 'walk', 'magaan', 'paa'],
        'positive_contexts': [
            'very lightweight',
            'easy to walk',
            'magaan sa paa',
            'feel like barefoot',
            'hindi pabigat',
            'sarap itakbo'
        ],
        'label': 'Very lightweight shoes'
    },
    'apparel_color_fast': {
        'keywords': ['color', 'fade', 'wash', 'kupas', 'kulay'],
        'positive_contexts': [
            'did not fade',
            'wash and wear',
            'hindi kumupas ang kulay',
            'color is vibrant',
            'hindi nanghawa',
            'stays bright after wash'
        ],
        'label': 'Color intact/No fading'
    },
    'apparel_sexy_fit': {
        'keywords': ['body', 'hug', 'curve', 'fit', 'litaw', 'shape'],
        'positive_contexts': [
            'body hugging',
            'sexy fit',
            'curves shown',
            'litaw ang shape',
            'flattering silhouette',
            'ganda sa katawan'
        ],
        'label': 'Sexy/Flattering fit'
    },
    'food_healthy': {
        'keywords': ['sugar', 'keto', 'health', 'guilt', 'tamis'],
        'positive_contexts': [
            'low sugar',
            'keto friendly',
            'healthy snack',
            'less guilt',
            'hindi masyadong matamis',
            'sakto lang sweetness'
        ],
        'label': 'Healthy alternative/Low sugar'
    },
    'food_well_packaged': {
        'keywords': ['seal', 'vacuum', 'wrap', 'safe', 'balot'],
        'positive_contexts': [
            'vacuum sealed',
            'safe ang food',
            'individually wrapped',
            'sealed tight',
            'malinis ang packaging',
            'food grade packaging'
        ],
        'label': 'Hygienic/Vacuum sealed packaging'
    },
    'home_absorbent': {
        'keywords': ['absorb', 'water', 'dry', 'sip', 'tuyo', 'tubig'],
        'positive_contexts': [
            'absorbs water well',
            'quick dry',
            'sipsip agad ang tubig',
            'mabilis matuyo',
            'very absorbent towel',
            'dry instantly'
        ],
        'label': 'Highly absorbent/Quick dry'
    },
    'home_scent_relaxing': {
        'keywords': ['relax', 'spa', 'smell', 'amoy', 'calm'],
        'positive_contexts': [
            'relaxing smell',
            'spa feels',
            'nakakarelax ang amoy',
            'calming scent',
            'amoy hotel',
            'not overpowering'
        ],
        'label': 'Relaxing/Spa-like scent'
    },
    'kitchen_sturdy_pan': {
        'keywords': ['heavy', 'metal', 'thick', 'kalan', 'kapal', 'manipis'],
        'positive_contexts': [
            'heavy base',
            'thick metal',
            'makapal ang kalan',
            'hindi manipis',
            'very sturdy pan',
            'premium feeling cookware'
        ],
        'label': 'Thick/Heavy duty cookware'
    },
    'furniture_elegant': {
        'keywords': ['expensive', 'elegant', 'finish', 'wood', 'mamahalin', 'looks'],
        'positive_contexts': [
            'looks expensive',
            'elegant finish',
            'premium wood texture',
            'mukhang mamahalin',
            'aesthetically pleasing',
            'adds beauty to room'
        ],
        'label': 'Elegant/Premium looking'
    },
    'appliance_fast_cooling': {
        'keywords': ['cool', 'fast', 'air', 'lamig', 'cold'],
        'positive_contexts': [
            'fast cool air',
            'malamig agad',
            'instant cold',
            'palamig agad ang kwarto',
            'super freezing',
            'cools room fast'
        ],
        'label': 'Fast cooling power'
    },
    'pet_grooming': {
        'keywords': ['soft', 'fur', 'smell', 'bango', 'aso', 'coat'],
        'positive_contexts': [
            'soft fur',
            'smells nice for days',
            'mabango ang aso ko',
            'shiny coat',
            'healthy fur',
            'hindi agad nangangamoy dog'
        ],
        'label': 'Effective pet grooming/Scent'
    },
    'automotive_durable_tire': {
        'keywords': ['thick', 'rubber', 'grip', 'kapal', 'gulong'],
        'positive_contexts': [
            'thick rubber',
            'excellent grip',
            'makapal ang gulong',
            'feels safe driving',
            'anti skid performance',
            'matibay na gulong'
        ],
        'label': 'Durable tire/Excellent grip'
    },
    'electronics_fast_charge': {
        'keywords': ['charge', 'quick', 'fast', 'bilis', 'puno'],
        'positive_contexts': [
            'fast charging works',
            'quick charge compatible',
            'mabilis mapuno',
            'charges in an hour',
            'super fast charge',
            'bilis mag 100'
        ],
        'label': 'Fast/Quick charging capability'
    },
    'seller_shipped_fast': {
        'keywords': ['ship', 'day', 'fast', 'logistics', 'bukas', 'bilis'],
        'positive_contexts': [
            'shipped same day',
            'super fast logistics',
            'kinabukasan nandito na',
            'bilis i-ship out',
            'prompt shipment',
            'delivered early'
        ],
        'label': 'Fast shipping/Early delivery'
    },
    'packaging_eco_friendly': {
        'keywords': ['plastic', 'paper', 'eco', 'friendly', 'kalikasan', 'wrap'],
        'positive_contexts': [
            'no plastic',
            'paper wrap used',
            'eco friendly packaging',
            'maayos sa kalikasan',
            'biodegradable wrap',
            'love the sustainable packing'
        ],
        'label': 'Eco-friendly/Sustainable packaging'
    },
    'toys_safe_for_kids': {
        'keywords': ['safe', 'material', 'edge', 'bata', 'kid', 'child'],
        'positive_contexts': [
            'safe materials',
            'no sharp edges',
            'safe para sa bata',
            'kid friendly',
            'non toxic paint',
            'sturdy for toddlers'
        ],
        'label': 'Safe/Kid-friendly toy'
    },
    'apparel_breathable': {
        'keywords': ['breathable', 'presko', 'hangin', 'lamig', 'cool', 'init'],
        'positive_contexts': [
            'hindi malagkit sa katawan',
            'very breathable',
            'presko sa balat',
            'malamig suotin',
            'good for summer',
            'di masyado mainit'
        ],
        'label': 'Breathable/Cool fabric'
    },
    'apparel_flattering_cut': {
        'keywords': ['fit', 'payat', 'shape', 'bagay', 'cut'],
        'positive_contexts': [
            'babagay kahit kanino',
            'slims the figure',
            'nakakapayat tingnan',
            'flattering cut',
            'maganda ang bagsak ng tela',
            'hides the belly'
        ],
        'label': 'Flattering cut/Slimming'
    },
    'apparel_thick_fabric': {
        'keywords': ['thick', 'makapal', 'see through', 'sheer'],
        'positive_contexts': [
            'makapal ang tela',
            'hindi see-through',
            'quality stitching',
            'thick material',
            'hindi bakat ang underwear',
            'hindi manipis'
        ],
        'label': 'Thick/Non-sheer fabric'
    },
    'apparel_easy_iron': {
        'keywords': ['iron', 'plantsa', 'lukot', 'wrinkle', 'gusot'],
        'positive_contexts': [
            'hindi madaling malukot',
            'wrinkle-free',
            'madali plantsahin',
            'no need to iron',
            'hindi gusutin',
            'kahit hindi plantsahin pwede na'
        ],
        'label': 'Easy-iron/Wrinkle-free'
    },
    'apparel_warm': {
        'keywords': ['warm', 'cold', 'weather', 'lamig', 'jacket', 'winter'],
        'positive_contexts': [
            'perfect for cold weather',
            'nakakapawi ng lamig',
            'keeps me warm',
            'good for aircon rooms',
            'thick jacket'
        ],
        'label': 'Provides good warmth'
    },
    'electronics_clear_audio': {
        'keywords': ['mic', 'audio', 'speaker', 'sound', 'clear', 'lakas'],
        'positive_contexts': [
            'crystal clear mic',
            'clear audio',
            'malakas ang speaker',
            'good sound quality',
            'hindi basag ang tunog',
            'crisp sound'
        ],
        'label': 'Clear Audio/Microphone'
    },
    'electronics_bass': {
        'keywords': ['bass', 'deep', 'tunog', 'buo', 'subwoofer'],
        'positive_contexts': [
            'deep bass',
            'malakas ang bass',
            'tunog buo',
            'ramdam ang bass',
            'perfect for edm',
            'punchy bass'
        ],
        'label': 'Deep/Powerful bass'
    },
    'electronics_easy_setup': {
        'keywords': ['setup', 'plug', 'play', 'automatic', 'connect'],
        'positive_contexts': [
            'plug and play',
            'automatic connect',
            'madali i-setup',
            'no drivers needed',
            'instant connection',
            'very easy to install'
        ],
        'label': 'Plug and play/Easy setup'
    },
    'electronics_cool_temps': {
        'keywords': ['cool', 'temp', 'init', 'airflow', 'fan'],
        'positive_contexts': [
            'hindi umiinit',
            'runs cool',
            'maganda airflow',
            'good thermal performance',
            'no overheating',
            'tamang temp lang'
        ],
        'label': 'Good cooling/Does not overheat'
    },
    'electronics_responsive_touch': {
        'keywords': ['touch', 'screen', 'smooth', 'swipe', 'pindot'],
        'positive_contexts': [
            'smooth screen',
            'multi-touch supported',
            'touch screen responsive',
            'mabilis pumindot',
            'walang ghost touch',
            'precise touch inputs'
        ],
        'label': 'Responsive touch screen'
    },
    'food_authentic_taste': {
        'keywords': ['authentic', 'original', 'taste', 'lasa', 'bahay'],
        'positive_contexts': [
            'authentic flavor',
            'lasang original',
            'lutong bahay',
            'same as the restaurant',
            'ang sarap ng timpla',
            'legit ang lasa'
        ],
        'label': 'Authentic/Home-cooked taste'
    },
    'food_spicy_kick': {
        'keywords': ['spicy', 'anghang', 'spice', 'chili', 'sili'],
        'positive_contexts': [
            'perfect ang anghang',
            'saktong spice',
            'malupit ang chili',
            'good spicy kick',
            'hindi nakakamatay na anghang',
            'spicy but tasty'
        ],
        'label': 'Perfect spicy kick'
    },
    'food_chewy': {
        'keywords': ['chewy', 'soft', 'kunat', 'melt', 'lambot'],
        'positive_contexts': [
            'chewy at soft',
            'hindi makunat',
            'melts in your mouth',
            'perfect texture',
            'tamang lambot lang'
        ],
        'label': 'Chewy/Perfect texture'
    },
    'food_generous_portion': {
        'keywords': ['portion', 'serving', 'laman', 'dami', 'siksik'],
        'positive_contexts': [
            'daming laman',
            'siksik sa dami',
            'generous serving',
            'sulit sa dami',
            'good portion size',
            'hindi bitin'
        ],
        'label': 'Generous portion/Serving'
    },
    'food_craving_satisfied': {
        'keywords': ['crave', 'craving', 'order', 'satisfy', 'ulit'],
        'positive_contexts': [
            'na-satisfy cravings ko',
            'will order again',
            'ang sarap ulitin',
            'hits the spot',
            'best comfort food',
            'craving satisfied'
        ],
        'label': 'Cravings satisfied/Will reorder'
    },
    'tagalog_praise_sulit': {
        'keywords': ['sulit', 'bawi', 'abot', 'mura', 'patawad'],
        'positive_contexts': [
            'sulit na sulit',
            'bawing bawi sa quality',
            'abot kaya ang presyo',
            'mura pero maganda',
            'walang patawad sa ganda',
            'sulit ang bayad'
        ],
        'label': 'Sulit/Bawing-bawi (Great Value)'
    },
    'tagalog_praise_matibay': {
        'keywords': ['tibay', 'pulido', 'alog', 'marupok', 'subok', 'tagal'],
        'positive_contexts': [
            'sobrang matibay',
            'pulido ang gawa',
            'walang alog',
            'hindi marupok',
            'pangmatagalan',
            'subok na matibay',
            'pang bugbugan'
        ],
        'label': 'Matibay/Pulido (Durable)'
    },
    'tagalog_praise_maganda_packaging': {
        'keywords': ['balot', 'kapal', 'bubble', 'tape', 'safe'],
        'positive_contexts': [
            'balot na balot',
            'kapal ng bubble wrap',
            'inawitan ng tape',
            'sobrang safe dumating',
            'secured ang item',
            'walang yupi ang kahon'
        ],
        'label': 'Balot na balot (Extremely secure packaging)'
    },
    'tagalog_praise_mabait_seller': {
        'keywords': ['bait', 'kausap', 'picture', 'ship', 'sabi'],
        'positive_contexts': [
            'mabait kausap',
            'madali masabihan',
            'nag sesend picture bago ship',
            'very responsive si kuya',
            'maayos kausap si seller'
        ],
        'label': 'Mabait kausap (Pleasant seller)'
    },
    'tagalog_praise_honest_review': {
        'keywords': ['legit', 'scam', 'totoo', 'tao', 'what'],
        'positive_contexts': [
            'legit seller',
            'hindi scam',
            'what you see is what you get',
            'totoong tao yung seller',
            'recommended store'
        ],
        'label': 'Legit Seller/Honest (Trustworthy)'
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
    },
    'wrong_item': {
        'keywords': ['wrong', 'color', 'mali', 'item', 'ask', 'gave'],
        'negative_contexts': [
            'gave me black one',
            'wrong color',
            'wrong item',
            'mali yung binigay',
            'asked for'
        ],
        'label': 'Wrong item/color shipped'
    },
    'fake_item': {
        'keywords': ['fake', 'original', 'legit', 'not', 'peke'],
        'negative_contexts': [
            'not romoss',
            'fake item',
            'not original',
            'hindi orig',
            'peke ito',
            'counterfeit'
        ],
        'label': 'Item seems fake/counterfeit'
    },
    'slow_charging': {
        'keywords': ['slow', 'charge', 'charging', 'bagal'],
        'negative_contexts': [
            'medyo mabagal lang',
            'mabagal mag charge',
            'slow charging',
            'ang tagal ma full'
        ],
        'label': 'Slow charging speed'
    },
    'fast_draining': {
        'keywords': ['ubos', 'drain', 'mabilis', 'battery', 'bilis'],
        'negative_contexts': [
            'basilis maubos',
            'bilis maubos',
            'mabilis malowbat',
            'fast draining battery',
            'drains fast',
            'mabilis maubos'
        ],
        'label': 'Battery drains fast'
    },
    'apparel_size_issue': {
        'keywords': ['size', 'small', 'big', 'kasya', 'masikip', 'maluwag'],
        'negative_contexts': [
            'not true to size',
            'too small',
            'too big',
            'wrong size',
            'maliit masyado',
            'masikip',
            'maluwag'
        ],
        'label': 'Sizing issues'
    },
    'apparel_fabric_issue': {
        'keywords': ['fabric', 'cloth', 'tela', 'manipis', 'mainit', 'tastas', 'cotton'],
        'negative_contexts': [
            'uncomfortable fabric',
            'manipis ang tela',
            'mainit sa katawan',
            'tastas',
            'poor fabric quality',
            'mabilis masira ang tela'
        ],
        'label': 'Low quality fabric/stitching'
    },
    'gadget_overheating': {
        'keywords': ['heat', 'hot', 'init', 'overheat'],
        'negative_contexts': [
            'fast heating',
            'overheating',
            'mabilis uminit',
            'sobrang init'
        ],
        'label': 'Overheating issues'
    },
    'gadget_defective': {
        'keywords': ['working', 'defect', 'sira', 'gumana'],
        'negative_contexts': [
            'defective',
            'not working',
            'sira agad',
            'hindi gumagana',
            'dead on arrival',
            'ayaw gumana'
        ],
        'label': 'Defective/Not working'
    },
    'skincare_allergic': {
        'keywords': ['break', 'allergy', 'itch', 'red', 'kati', 'pimple'],
        'negative_contexts': [
            'broke out',
            'allergic reaction',
            'makati sa mukha',
            'red spots appeared',
            'tinubuan ako ng pimples',
            'nangati ako',
            'did not suit my skin'
        ],
        'label': 'Allergic reaction/Acne breakout'
    },
    'skincare_smell_bad': {
        'keywords': ['smell', 'scent', 'baho', 'amoy', 'toxic', 'luma'],
        'negative_contexts': [
            'amoy luma',
            'smells toxic',
            'weird smell',
            'mabaho',
            'chemical smell',
            'amoy panis',
            'too overpowering scent'
        ],
        'label': 'Bad/Chemical smell'
    },
    'makeup_smudge': {
        'keywords': ['smudge', 'panda', 'hulas', 'kalat', 'stay'],
        'negative_contexts': [
            'madali mahulas',
            'smudges easily',
            'panda eyes',
            'nagkalat agad',
            'doesn\'t stay long',
            'melts away'
        ],
        'label': 'Smudges easily/Not long lasting'
    },
    'haircare_dry': {
        'keywords': ['dry', 'sticky', 'fall', 'hair', 'buhaghag', 'lagas'],
        'negative_contexts': [
            'hair became dry',
            'sticky hair feeling',
            'caused hairfall',
            'naging buhaghag',
            'naglalagas buhok',
            'tigas sa buhok',
            'pangit sa buhok'
        ],
        'label': 'Causes dry hair/Hairfall'
    },
    'shoes_blisters': {
        'keywords': ['pain', 'hurt', 'blister', 'sakit', 'tigas', 'paa'],
        'negative_contexts': [
            'masakit sa paa',
            'matigas ang swelas',
            'got blisters',
            'hurts to walk',
            'nagkasugat paa ko',
            'hindi comfortable ipanglakad'
        ],
        'label': 'Uncomfortable / Causes blisters'
    },
    'bag_torn_strap': {
        'keywords': ['tear', 'torn', 'strap', 'zip', 'sira', 'putol', 'punit'],
        'negative_contexts': [
            'naputol ang strap',
            'sira agad zipper',
            'punit agad',
            'strap broke',
            'zipper got stuck',
            'marupok ang tahi'
        ],
        'label': 'Broken straps/Zippers/Torn'
    },
    'jewelry_faded': {
        'keywords': ['fade', 'rust', 'green', 'itim', 'kalawang'],
        'negative_contexts': [
            'nangalawang agad',
            'turned my skin green',
            'nag fade agad yung kulay',
            'umitim',
            'kinalawang',
            'color faded quickly',
            'tarnished after one use'
        ],
        'label': 'Fades quickly/Tarnishes'
    },
    'food_expired': {
        'keywords': ['expire', 'stale', 'mold', 'panis', 'amag', 'luma'],
        'negative_contexts': [
            'amoy panis',
            'expired item',
            'stale taste',
            'kalyeng may amag',
            'inamag',
            'near expiration',
            'ang luma na'
        ],
        'label': 'Expired/Moldy/Stale'
    },
    'food_tastes_bad': {
        'keywords': ['taste', 'lasa', 'alat', 'pangit', 'fake'],
        'negative_contexts': [
            'maalat masyado',
            'walang lasa',
            'pangit lasa',
            'fake taste',
            'hindi masarap',
            'weird taste',
            'lasang chemical'
        ],
        'label': 'Bad taste/Quality'
    },
    'home_rust': {
        'keywords': ['rust', 'rusty', 'kalawang', 'bakal'],
        'negative_contexts': [
            'kinalawang agad',
            'rusty parts',
            'rusted easily',
            'nilawang',
            'rusting after wash'
        ],
        'label': 'Rusts easily'
    },
    'home_hard_to_clean': {
        'keywords': ['clean', 'stick', 'linis', 'sunog', 'dikit'],
        'negative_contexts': [
            'dumidikit ang pagkain',
            'mahirap hugasan',
            'nasusunog ilalim',
            'hard to clean',
            'food sticks',
            'stains easily'
        ],
        'label': 'Hard to clean/Sticks'
    },
    'kitchen_dull': {
        'keywords': ['dull', 'cut', 'purol', 'blade', 'talim'],
        'negative_contexts': [
            'mapurol',
            'can\'t cut well',
            'dull blade',
            'hindi makahiwa',
            'walang talim',
            'useless to cut'
        ],
        'label': 'Dull blade/Hard to cut'
    },
    'appliance_noisy': {
        'keywords': ['noise', 'loud', 'vibrate', 'ingay', 'tunog'],
        'negative_contexts': [
            'maingay motor',
            'vibrating too much',
            'tunog helicopter',
            'super loud',
            'nakakabingi ang ingay',
            'maingay pag umaandar'
        ],
        'label': 'Too noisy/Loud vibration'
    },
    'furniture_missing_parts': {
        'keywords': ['miss', 'part', 'kulang', 'piece', 'tornilyo', 'incomplete'],
        'negative_contexts': [
            'kulang tornilyo',
            'missing pieces',
            'incomplete parts',
            'may kulang na parts',
            'walang manual',
            'kulang accessories'
        ],
        'label': 'Missing parts/Incomplete'
    },
    'pet_sick': {
        'keywords': ['sick', 'vomit', 'diarrhea', 'suka', 'tae', 'ayaw'],
        'negative_contexts': [
            'pet got sick',
            'nagsuka aso ko',
            'nagtae pusa ko',
            'diarrhea',
            'didn\'t eat it',
            'ayaw kainin',
            'nagka allergy alaga ko'
        ],
        'label': 'Pet got sick/Refused to eat'
    },
    'automotive_dim': {
        'keywords': ['dim', 'dark', 'light', 'hina', 'dilim'],
        'negative_contexts': [
            'mahina ilaw',
            'not bright enough',
            'madilim',
            'dim LED',
            'parang pundido',
            'walang liwanag'
        ],
        'label': 'Dim light/Not bright'
    },
    'seller_rude': {
        'keywords': ['rude', 'attitude', 'suplada', 'snob', 'reply', 'customer service'],
        'negative_contexts': [
            'suplada si seller',
            'bad customer service',
            'no reply at all',
            'rude reply',
            'snob ang seller',
            'unaccommodating',
            'attitude si seller'
        ],
        'label': 'Rude/Unresponsive seller'
    },
    'packaging_poor': {
        'keywords': ['pack', 'yupi', 'break', 'basag', 'wasak', 'spill', 'bubble wrap'],
        'negative_contexts': [
            'nayupi ang box',
            'basag pagdating',
            'no bubble wrap',
            'spilled item',
            'wasak ang packaging',
            'poor packaging',
            'tapon tapon'
        ],
        'label': 'Poor packaging/Damaged in transit'
    },
    'delivery_rider_rude': {
        'keywords': ['rider', 'courier', 'delivery', 'rude', 'attitude', 'tamad', 'peke'],
        'negative_contexts': [
            'rude courier',
            'peke proof of delivery',
            'tamad na rider',
            'hindi dineliver sa bahay',
            'masama ugali ng rider',
            'fake delivery attempt',
            'tinapon lang sa labas'
        ],
        'label': 'Rude/Unprofessional courier'
    },
    'bag_flaking_leather': {
        'keywords': ['leather', 'fake', 'flake', 'peel', 'balat'],
        'negative_contexts': [
            'fake leather',
            'nagbabalat',
            'flaking',
            'peeling off easily',
            'leather is chipping',
            'tanggal agad balat'
        ],
        'label': 'Flaking/Peeling leather material'
    },
    'skincare_sticky': {
        'keywords': ['sticky', 'heavy', 'skin', 'lagkit', 'mukha'],
        'negative_contexts': [
            'sticky feeling',
            'heavy on skin',
            'malagkit sa mukha',
            'hindi naabsorb',
            'feels greasy',
            'oily finish'
        ],
        'label': 'Sticky/Greasy feeling'
    },
    'makeup_clumpy': {
        'keywords': ['clump', 'mascara', 'patchy', 'buo', 'mamuo'],
        'negative_contexts': [
            'clumpy mascara',
            'patchy foundation',
            'buo buo',
            'namumuo',
            'not blending well',
            'cakey finish'
        ],
        'label': 'Clumpy/Cakey/Patchy makeup'
    },
    'haircare_strong_scent': {
        'keywords': ['smell', 'overwhelming', 'matapang', 'headache', 'amoy'],
        'negative_contexts': [
            'overwhelming smell',
            'amoy matapang',
            'gives me headache',
            'masakit sa ilong',
            'too much perfume',
            'strong chemical smell'
        ],
        'label': 'Overwhelming/Strong scent'
    },
    'shoes_slippery': {
        'keywords': ['slip', 'sole', 'grip', 'dulas', 'tumba'],
        'negative_contexts': [
            'slippery sole',
            'no grip',
            'madulas',
            'muntik matumba',
            'dangerous on wet floors',
            'zero traction'
        ],
        'label': 'Slippery/No traction'
    },
    'apparel_itchy': {
        'keywords': ['itchy', 'fabric', 'scratch', 'makati', 'katawan'],
        'negative_contexts': [
            'itchy fabric',
            'scratchy material',
            'makati sa katawan',
            'prickly feeling',
            'irritates my skin',
            'rough texture'
        ],
        'label': 'Itchy/Scratchy fabric'
    },
    'apparel_shrinks': {
        'keywords': ['shrink', 'wash', 'liit', 'labhan'],
        'negative_contexts': [
            'shrunk after wash',
            'lumiit nung nilabhan',
            'naging crop top',
            'shrank immediately',
            'not pre-shrunk'
        ],
        'label': 'Shrinks largely after wash'
    },
    'food_too_sweet': {
        'keywords': ['sweet', 'sugar', 'umay', 'diabetes', 'tamis'],
        'negative_contexts': [
            'too sweet',
            'nakakaumay',
            'diabetes in a box',
            'sobrang tamis',
            'pure sugar taste',
            'sickeningly sweet'
        ],
        'label': 'Too sweet/Sugary'
    },
    'food_melted': {
        'keywords': ['melt', 'chocolate', 'water', 'tubig', 'tunaw'],
        'negative_contexts': [
            'melted chocolates',
            'naging tubig',
            'tunaw na',
            'melted in transit',
            'liquified completely',
            'messy and melted'
        ],
        'label': 'Melted upon arrival'
    },
    'home_flimsy_rack': {
        'keywords': ['wobble', 'unstable', 'tumba', 'alog', 'marupok'],
        'negative_contexts': [
            'unstable',
            'wobbles',
            'madali matumba',
            'alog',
            'very flimsy stand',
            'marupok'
        ],
        'label': 'Flimsy/Unstable build'
    },
    'home_fading_color': {
        'keywords': ['transfer', 'color', 'bleed', 'kulay', 'hawa'],
        'negative_contexts': [
            'transferred color',
            'nangulag',
            'nagbleed ang kulay',
            'nanghawa sa labahin',
            'faded quickly after wash'
        ],
        'label': 'Dyes bleed/Color rapidly fades'
    },
    'kitchen_burnt_smell': {
        'keywords': ['smell', 'burnt', 'plastic', 'sunog', 'short circuit'],
        'negative_contexts': [
            'smells like burnt plastic',
            'amoy sunog',
            'short circuit',
            'umbelievable smoke',
            'smelled burning wires',
            'dangerous to use'
        ],
        'label': 'Burnt smell/Electrical hazard'
    },
    'furniture_chipped': {
        'keywords': ['chip', 'paint', 'scratch', 'gasgas', 'tuklap'],
        'negative_contexts': [
            'chipped paint',
            'many scratches',
            'may gasgas',
            'tuklap',
            'damaged surface',
            'dented wood'
        ],
        'label': 'Chipped paint/Visible scratches'
    },
    'appliance_leak': {
        'keywords': ['leak', 'water', 'tulo', 'basa', 'floor'],
        'negative_contexts': [
            'leaks water',
            'tumutulo',
            'basang basa floor',
            'spitting water',
            'leaking tank'
        ],
        'label': 'Appliance leaks water'
    },
    'pet_bad_odor': {
        'keywords': ['neutralize', 'scent', 'baho', 'amoy', 'kwenta'],
        'negative_contexts': [
            'didn\'t neutralize scent',
            'bumaho',
            'walang kwenta amoy',
            'made it smell worse',
            'does not control odor'
        ],
        'label': 'Poor odor control'
    },
    'automotive_blinding': {
        'keywords': ['bright', 'blind', 'light', 'bulag'],
        'negative_contexts': [
            'too bright',
            'blinding lights',
            'nakakabulag',
            'illegal brightness',
            'bothers other drivers'
        ],
        'label': 'Blinding/Illegal light brightness'
    },
    'electronics_overheating_charger': {
        'keywords': ['hot', 'plug', 'paso', 'charger', 'init'],
        'negative_contexts': [
            'super hot plug',
            'nakakapasong charger',
            'melts the plastic',
            'dangerous temperature',
            'charger overheated'
        ],
        'label': 'Overheating electrical plug/charger'
    },
    'seller_sent_empty': {
        'keywords': ['empty', 'box', 'bato', 'laman', 'scammer'],
        'negative_contexts': [
            'empty box',
            'bato ang laman',
            'scammer',
            'sent rocks',
            'missing item entirely',
            'stolen during transit'
        ],
        'label': 'Empty package/Scam'
    },
    'packaging_difficult_open': {
        'keywords': ['tape', 'hard', 'open', 'buksan', 'hirap'],
        'negative_contexts': [
            'too much tape',
            'hard to open',
            'mahirap buksan',
            'took 20 minutes to unwrap',
            'excessively wrapped in plastic'
        ],
        'label': 'Excessive/Frustrating packaging'
    },
    'toys_choking_hazard': {
        'keywords': ['danger', 'small', 'part', 'break', 'delikado', 'bata'],
        'negative_contexts': [
            'dangerous small parts',
            'easily broken pieces',
            'delikado sa bata',
            'choking hazard',
            'snapped instantly causing sharp edges',
            'not safe at all'
        ],
        'label': 'Safety hazard for kids'
    },
    'apparel_see_through': {
        'keywords': ['see', 'through', 'bakat', 'nipis', 'underwear', 'translucent'],
        'negative_contexts': [
            'see-through',
            'bakat underwear',
            'sobrang manipis',
            'translucent fabric',
            'can see everything',
            'kailangan ng inner wear'
        ],
        'label': 'See-through/Too thin'
    },
    'apparel_loose_threads': {
        'keywords': ['thread', 'tastas', 'stitch', 'tahi', 'loose'],
        'negative_contexts': [
            'daming tastas',
            'loose threads',
            'poor stitching',
            'tabingi ang tahi',
            'madaling matastas',
            'punit agad ang tahi'
        ],
        'label': 'Loose threads/Poor stitching'
    },
    'apparel_wrinkles_easy': {
        'keywords': ['wrinkle', 'lukot', 'gusot', 'plantsa', 'iron'],
        'negative_contexts': [
            'lukot na lukot',
            'wrinkles easily',
            'hirap plantsahin',
            'laging gusot',
            'looks messy even after ironing',
            'madali malukot'
        ],
        'label': 'Wrinkles easily/Hard to iron'
    },
    'apparel_tight_armpit': {
        'keywords': ['tight', 'armpit', 'kilikili', 'sleeve', 'galaw', 'sikip'],
        'negative_contexts': [
            'masikip sa kilikili',
            'tight sleeves',
            'hindi makagalaw',
            'masikip sa braso',
            'uncomfortable armholes',
            'restricted movement'
        ],
        'label': 'Tight armholes/sleeves'
    },
    'apparel_fading_print': {
        'keywords': ['print', 'fade', 'crack', 'tuklap', 'logo'],
        'negative_contexts': [
            'tuklap ang print',
            'cracked design',
            'fading logo',
            'print washes off',
            'pangit pagkaprint',
            'natuklap agad'
        ],
        'label': 'Fading/Cracking printed design'
    },
    'electronics_static_noise': {
        'keywords': ['static', 'buzz', 'noise', 'garalgal', 'tunog'],
        'negative_contexts': [
            'static audio',
            'buzzing sound',
            'tunog garalgal',
            'basag ang tunog',
            'interference noise',
            'pangit ng mic quality'
        ],
        'label': 'Static/Buzzing audio output'
    },
    'electronics_dead_pixel': {
        'keywords': ['dead', 'pixel', 'line', 'lcd', 'screen', 'sira'],
        'negative_contexts': [
            'dead pixel',
            'line on screen',
            'sira lcd',
            'may black spots',
            'defective display',
            'broken screen out of the box'
        ],
        'label': 'Dead pixels/Screen defects'
    },
    'electronics_ghost_touch': {
        'keywords': ['ghost', 'touch', 'kusa', 'pindot', 'glitch'],
        'negative_contexts': [
            'ghost touch',
            'kusang pinipindot',
            'glitchy screen',
            'unresponsive touch',
            'hindi macontrol',
            'screen jumping'
        ],
        'label': 'Ghost touch/Unresponsive screen'
    },
    'electronics_battery_swollen': {
        'keywords': ['battery', 'swollen', 'bloated', 'lobo', 'baterya'],
        'negative_contexts': [
            'lumobo ang battery',
            'swollen battery',
            'bloated agad',
            'battery expanding',
            'delikadong lumobo',
            'popped open due to battery'
        ],
        'label': 'Swollen/Bloated battery hazard'
    },
    'electronics_weak_signal': {
        'keywords': ['signal', 'wifi', 'drop', 'hina', 'sagap', 'connection'],
        'negative_contexts': [
            'walang signal',
            'drops wifi',
            'mahina sagap',
            'keeps losing connection',
            'weak bluetooth range',
            'hindi makasagap ng wifi'
        ],
        'label': 'Weak signal/Poor reception'
    },
    'food_undercooked': {
        'keywords': ['raw', 'hilaw', 'cook', 'luto', 'blood'],
        'negative_contexts': [
            'raw inside',
            'hilaw ang loob',
            'hindi luto',
            'undercooked meat',
            'still bloody',
            'hilaw pa ang tinapay'
        ],
        'label': 'Undercooked/Raw inside'
    },
    'food_greasy': {
        'keywords': ['grease', 'oil', 'mantika', 'oily', 'umay'],
        'negative_contexts': [
            'sobrang oily',
            'filled with oil',
            'nakakaumay ang mantika',
            'too greasy',
            'swimming in oil',
            'puro mantika'
        ],
        'label': 'Too greasy/Oily'
    },
    'food_tough': {
        'keywords': ['tough', 'bite', 'tigas', 'kunat', 'nguya'],
        'negative_contexts': [
            'makunat',
            'hard to bite',
            'ang tigas',
            'overcooked and tough',
            'parang goma',
            'hindi manguya'
        ],
        'label': 'Tough/Hard to chew'
    },
    'food_portion_too_small': {
        'keywords': ['portion', 'small', 'konti', 'bite', 'mahal', 'bitin'],
        'negative_contexts': [
            'konti ng laman',
            'bite size lang',
            'ang mahal pero ang konti',
            'sobrang bitin',
            'scam sa dami',
            'too small serving'
        ],
        'label': 'Too small portion/Serving'
    },
    'food_crushed': {
        'keywords': ['crush', 'durog', 'bubog', 'crumbs', 'sira'],
        'negative_contexts': [
            'durog durog nung dumating',
            'puro bubog',
            'turned into crumbs',
            'sira sira ang food',
            'wasak yung pagkain',
            'basag ang cookies'
        ],
        'label': 'Food crushed/destroyed in transit'
    },
    'tagalog_complaint_scam': {
        'keywords': ['manloloko', 'buraot', 'order', 'sayang', 'budol', 'scam'],
        'negative_contexts': [
            'manloloko',
            'buraot yung seller',
            'wag kayo oorder dito',
            'sayang pera',
            'isa itong budol',
            'scam toh'
        ],
        'label': 'Budol/Scam (Fraudulent)'
    },
    'tagalog_complaint_pangit_ugali': {
        'keywords': ['suplada', 'pansin', 'seen', 'bastos', 'ugali', 'tanong'],
        'negative_contexts': [
            'suplada si seller',
            'di namamansin sa chat',
            'seenzoned lang',
            'bastos kausap',
            'galit pa nagtanong lang',
            'masama ugali'
        ],
        'label': 'Bastos kausap/Suplada (Rude seller)'
    },
    'tagalog_complaint_sira': {
        'keywords': ['wasak', 'basag', 'gutay', 'durog', 'yupi', 'kahon'],
        'negative_contexts': [
            'wasak na wasak',
            'basag pagbukas',
            'gutay-gutay ang balot',
            'durog',
            'nayupi ang kahon',
            'sira na pagdating'
        ],
        'label': 'Wasak/Durog (Severe physical damage)'
    },
    'tagalog_complaint_mali': {
        'keywords': ['kulay', 'mali', 'bulag', 'padala', 'order'],
        'negative_contexts': [
            'ibang kulay',
            'mali pinadala',
            'bulag ba kayo',
            'hindi eto order ko',
            'mali mali binibigay'
        ],
        'label': 'Bulag/Mali padala (Completely wrong item sent)'
    },
    'tagalog_complaint_mahal': {
        'keywords': ['overpriced', 'ginto', 'presyo', 'taga', 'mahal'],
        'negative_contexts': [
            'overpriced masyado',
            'ginto ang presyo',
            'taga mag presyo',
            'mapagmahal',
            'sobrang mahal para sa quality',
            'nakawan ang presyuhan'
        ],
        'label': 'Ginto presyo (Overpriced/Rip-off)'
    }
}