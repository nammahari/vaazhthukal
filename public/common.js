const MOODS = ['Ripe', 'Sunny', 'Gentle', 'Lucky', 'Sweet', 'Brave', 'Breezy', 'Early', 'Golden', 'Cheerful', 'Patient', 'Warm', 'Curious', 'Kind', 'Steady', 'Barefoot'];
const THINGS = ['Mango', 'Jackfruit', 'Tender Coconut', 'Jasmine', 'Palm Tree', 'Sparrow', 'Banyan', 'Monsoon', 'Guava', 'Parrot', 'Squirrel', 'Paddy Field', 'Lotus', 'Peacock', 'Tamarind', 'River'];

const pick = list => list[Math.floor(Math.random() * list.length)];

export const randomName = () => `${pick(MOODS)} ${pick(THINGS)}`;

export const REACTIONS = { '❤️': 'Love', '🤗': 'Hug', '👏': 'Clap', '🙏': 'Thank you', '🎉': 'Celebrate' };

export function warmth(counts) {
	const given = Object.keys(REACTIONS).filter(e => counts[e]).sort((a, b) => counts[b] - counts[a]);
	if (!given.length) return '';
	const total = given.reduce((sum, e) => sum + counts[e], 0);
	return `<span class="warmth" aria-label="${total} ${total === 1 ? 'reaction' : 'reactions'}">${given.slice(0, 3).join('')} ${total}</span>`;
}

export const size = length => length <= 40 ? 'xl' : length <= 110 ? 'l' : length <= 240 ? 'm' : 's';
