/**
 * What Mano says. `ur` is shown on screen and spoken. `hi` is the same line in
 * Devanagari, for devices that have a Hindi voice but no Urdu one.
 * Draft lines: have a fluent speaker check them, then record them (see
 * src/audio/recordings.ts).
 */
export const LINES = {
  intro: { ur: 'سلام! میں مانو ہوں۔ آؤ، مل کر انگلش بولیں!', hi: 'सलाम! मैं मानो हूँ। आओ, मिल कर इंग्लिश बोलें!' },
  hello: { ur: 'مجھے ہیلو کہو! بولو', hi: 'मुझे हेलो कहो! बोलो' },
  cat: { ur: 'میں کون ہوں؟ میں بلی ہوں! بولو', hi: 'मैं कौन हूँ? मैं बिल्ली हूँ! बोलो' },
  jump: { ur: 'جتنا زور سے بولو گے، اتنا اونچا کودوں گی! بولو', hi: 'जितना ज़ोर से बोलोगे, उतना ऊँचा कूदूँगी! बोलो' },
  choose: { ur: 'بھوک لگی ہے! کیا کھاؤں؟ دودھ یا مچھلی؟', hi: 'भूख लगी है! क्या खाऊँ? दूध या मछली?' },
  order: { ur: 'مزے کا! اب منگواؤ۔ بولو', hi: 'मज़े का! अब मँगवाओ। बोलो' },
  night: { ur: 'پیٹ بھر گیا، نیند آ رہی ہے۔ بولو', hi: 'पेट भर गया, नींद आ रही है। बोलो' },
  wow: { ur: 'واہ واہ!', hi: 'वाह वाह!' },
  yum: { ur: 'مزہ آ گیا!', hi: 'मज़ा आ गया!' },
  again: { ur: 'مجھے سنائی نہیں دیا۔ زور سے بولو', hi: 'मुझे सुनाई नहीं दिया। ज़ोर से बोलो' },
  skip: { ur: 'کوئی بات نہیں، آگے چلتے ہیں!', hi: 'कोई बात नहीं, आगे चलते हैं!' },
  end: { ur: 'شاباش! آج ہم نے انگلش بولی!', hi: 'शाबाश! आज हमने इंग्लिश बोली!' },
} as const;

export type LineId = keyof typeof LINES;
export type Food = 'milk' | 'fish';
export type Reaction = 'wave' | 'spin' | 'jump' | 'eat' | 'sleep';

export type Beat = { ask: LineId; reaction: Reaction; choose?: boolean; phrase: (food: Food) => string };

export const STORY: readonly Beat[] = [
  { ask: 'hello', reaction: 'wave', phrase: () => 'Hello!' },
  { ask: 'cat', reaction: 'spin', phrase: () => 'Cat!' },
  { ask: 'jump', reaction: 'jump', phrase: () => 'Jump!' },
  { ask: 'order', reaction: 'eat', choose: true, phrase: (f) => (f === 'milk' ? 'Milk, please!' : 'Fish, please!') },
  { ask: 'night', reaction: 'sleep', phrase: () => 'Good night!' },
];
