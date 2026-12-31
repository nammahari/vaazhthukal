const MOODS = ['Ripe', 'Sunny', 'Gentle', 'Lucky', 'Sweet', 'Brave', 'Breezy', 'Early', 'Golden', 'Cheerful', 'Patient', 'Warm', 'Curious', 'Kind', 'Steady', 'Barefoot'];
const THINGS = ['Mango', 'Jackfruit', 'Tender Coconut', 'Jasmine', 'Palm Tree', 'Sparrow', 'Banyan', 'Monsoon', 'Guava', 'Parrot', 'Squirrel', 'Paddy Field', 'Lotus', 'Peacock', 'Tamarind', 'River'];

const pick = list => list[Math.floor(Math.random() * list.length)];

export const randomName = () => `${pick(MOODS)} ${pick(THINGS)}`;

export const size = length => length <= 40 ? 'xl' : length <= 110 ? 'l' : length <= 240 ? 'm' : 's';
