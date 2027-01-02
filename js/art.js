// The records and books in the treasury's rooms. A tap pulls one out and says its title and who made it.
// The plain page in index.html (#into) lists the same ones.
export const ALBUMS = [
  { id: 'mbdtf', title: 'My Beautiful Dark Twisted Fantasy', by: 'Kanye West' },
  { id: 'graduation', title: 'Graduation', by: 'Kanye West' },
  { id: 'too-late', title: 'If You’re Reading This It’s Too Late', by: 'Drake' },
  { id: 'take-care', title: 'Take Care', by: 'Drake' },
  { id: 'miseducation', title: 'The Miseducation of Lauryn Hill', by: 'Lauryn Hill' },
  { id: 'sailing-souls', title: 'Sailing Soul(s)', by: 'Jhené Aiko' },
  { id: 'rodeo', title: 'Rodeo', by: 'Travis Scott' },
  { id: 'ds2', title: 'DS2', by: 'Future' },
].map(a => ({ ...a, img: `img/album-${a.id}.jpg` }));

// `wide` is each cover's width divided by its height, `spine` the words on its back, `cloth` the binding and `ink` its lettering
export const BOOKS = [
  { id: 'harry-potter', title: 'Harry Potter', by: 'J.K. Rowling', wide: .685, thick: .36, cloth: '#5a1a16', ink: '#f0c766' },
  { id: '1984', title: '1984', by: 'George Orwell', wide: .67, thick: .27, cloth: '#9c1f16', ink: '#f6e7c8' },
  { id: 'why-nations-fail', title: 'Why Nations Fail', by: 'Daron Acemoglu and James A. Robinson', short: 'Acemoglu · Robinson', wide: .67, thick: .36, cloth: '#7fb0bd', ink: '#17140f' },
  { id: 'great-gatsby', title: 'The Great Gatsby', by: 'F. Scott Fitzgerald', wide: .689, thick: .27, cloth: '#0f3f5e', ink: '#f2e3b4' },
  { id: 'mockingbird', title: 'To Kill a Mockingbird', by: 'Harper Lee', wide: .666, thick: .31, cloth: '#17130f', ink: '#8fc774' },
  { id: 'animal-farm', title: 'Animal Farm', by: 'George Orwell', wide: .609, thick: .25, cloth: '#7c2b1c', ink: '#f6e2b0' },
  { id: 'zero-to-one', title: 'Zero to One', by: 'Peter Thiel with Blake Masters', short: 'Peter Thiel', wide: .667, thick: .27, cloth: '#39597c', ink: '#ffffff' },
].map(b => ({ ...b, img: `img/book-${b.id}.jpg` }));
