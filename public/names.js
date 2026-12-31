const moods = ['Ripe', 'Sunny', 'Gentle', 'Lucky', 'Sweet', 'Brave', 'Breezy', 'Early', 'Golden', 'Cheerful', 'Patient', 'Warm', 'Curious', 'Kind', 'Steady', 'Barefoot'];
const things = ['Mango', 'Jackfruit', 'Tender Coconut', 'Jasmine', 'Palm Tree', 'Sparrow', 'Banyan', 'Monsoon', 'Guava', 'Parrot', 'Squirrel', 'Paddy Field', 'Lotus', 'Peacock', 'Tamarind', 'River'];

const pick = list => list[Math.floor(Math.random() * list.length)];

export const randomName = () => `${pick(moods)} ${pick(things)}`;
