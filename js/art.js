// What hangs in the treasury. The words for each one are in index.html, under the same id.
export const ALBUMS = [
  { id: 'mbdtf', title: 'My Beautiful Dark\nTwisted Fantasy', artist: 'Kanye West' },
  { id: 'too-late', title: 'If You’re Reading This\nIt’s Too Late', artist: 'Drake' },
  { id: 'miseducation', title: 'The Miseducation\nof Lauryn Hill', artist: 'Lauryn Hill' },
  { id: 'rodeo', title: 'Rodeo', artist: 'Travis Scott' },
].map(a => ({ ...a, img: `img/album-${a.id}.jpg` }));

// `wide` is each cover's width divided by its height
export const BOOKS = [
  { id: 'harry-potter', title: 'Harry Potter', wide: .685 },
  { id: '1984', title: '1984', wide: .67 },
  { id: 'animal-farm', title: 'Animal Farm', wide: .609 },
  { id: 'zero-to-one', title: 'Zero to One', wide: .667 },
].map(b => ({ ...b, img: `img/book-${b.id}.jpg` }));
