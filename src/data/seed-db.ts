import users from "./users.json";
import authors from "./authors.json";
import genres from "./genres.json";
import characters from "./characters.json";
import settings from "./settings.json";
import books from "./books.json";
import editions from "./editions.json";
import bookLists from "./book-lists.json";
import ratings from "./ratings.json";
import * as userModel from "../models/user";
import * as authorModel from "../models/author";
import * as genreModel from "../models/genre";
import * as characterModel from "../models/character";
import * as settingModel from "../models/setting";
import * as bookModel from "../models/book";
import * as editionModel from "../models/edition";
import * as bookListModel from "../models/book-list";
import * as ratingModel from "../models/rating";
import { Types } from "mongoose";
import { initMongo } from "../mongo-setup";

export const addUsers = async () => {
  const addedUsers = await userModel.User.insertMany(users);
  console.log(`${addedUsers.length} users successfully added`);
  return addedUsers;
};

const addAuthors = async () => {
  const addedAuthors = await authorModel.Author.insertMany(authors);
  console.log(`${addedAuthors.length} authors successfully added`);
  return addedAuthors;
};

const addGenres = async () => {
  const addedGenres = await genreModel.Genre.insertMany(genres);
  console.log(`${addedGenres.length} genres successfully added`);
  return addedGenres;
};

const addCharacters = async () => {
  const addedCharacters = await characterModel.Character.insertMany(characters);
  console.log(`${addedCharacters.length} characters successfully added`);
  return addedCharacters;
};

const addSettings = async () => {
  const addedSettings = await settingModel.Setting.insertMany(settings);
  console.log(`${addedSettings.length} settings successfully added`);
  return addedSettings;
};

const addBooks = async () => {
  const addedAuthors = await addAuthors();
  const addedGenres = await addGenres();
  const addedCharacters = await addCharacters();
  const addedSettings = await addSettings();

  const addedAuthorsIds = addedAuthors.reduce<{
    [key: string]: Types.ObjectId;
  }>((acc, author) => {
    acc[author.name] = author._id;
    return acc;
  }, {});

  const addedGenresIds = addedGenres.reduce<{
    [key: string]: Types.ObjectId;
  }>((acc, genre) => {
    acc[genre.name] = genre._id;
    return acc;
  }, {});

  const addedcharacters = addedCharacters.reduce<{
    [key: string]: Types.ObjectId;
  }>((acc, character) => {
    acc[character.name] = character._id;
    return acc;
  }, {});

  const addedSettingsIds = addedSettings.reduce<{
    [key: string]: Types.ObjectId;
  }>((acc, setting) => {
    acc[setting.name] = setting._id;
    return acc;
  }, {});

  const parsedBooks = books.map((book) => ({
    originalTitle: book.originalTitle,
    author: addedAuthorsIds[book.authorName],
    relatedGenres: book.relatedGenresNames.map((name) => addedGenresIds[name]),
    firstPublished: book.firstPublished,
    characters: book.charactersNames.map((name) => addedcharacters[name]),
    setting: book.settingsNames.map((name) => addedSettingsIds[name]),
  }));

  const addedBooks = await bookModel.Book.insertMany(parsedBooks);
  console.log(`${addedBooks.length} books successfully added`);
  return addedBooks;
};

const addEditions = async () => {
  const addedBooks = await addBooks();

  const addedBooksIds = addedBooks.reduce<{
    [key: string]: Types.ObjectId;
  }>((acc, book) => {
    acc[book.originalTitle] = book._id;
    return acc;
  }, {});

  const parsedEditions = editions.map((edition) => ({
    ...edition,
    book: addedBooksIds[edition.bookOriginalTitle],
    bookOriginalTitle: undefined,
  }));

  const addedEditions = await editionModel.Edition.insertMany(parsedEditions);
  console.log(`${addedEditions.length} editions successfully added`);
  return addedEditions;
};

type BookCode = {
  ISBN?: string;
  ASIN?: string;
};

const getSortedEditionIds = async (bookCodes: BookCode[]) => {
  const editions = await editionModel.Edition.find({
    $or: bookCodes,
  }).select("_id ISBN ASIN");

  const editionMap = new Map();
  editions.forEach((edition) => {
    if (edition.ISBN) editionMap.set(edition.ISBN, edition._id);
    if (edition.ASIN) editionMap.set(edition.ASIN, edition._id);
  });

  const sortedEditionsIds = bookCodes.map((code) => {
    const [_, value] = Object.entries(code)[0];
    return editionMap.get(value) || null;
  });

  return sortedEditionsIds;
};

const getGenresIds = async (genresNames: string[]) => {
  const genres = await genreModel.Genre.find({
    name: { $in: genresNames },
  });

  const genreMap = new Map();
  genres.forEach((genre) => {
    genreMap.set(genre.name, genre._id);
  });

  const genresIds = genresNames.map((genreName) => {
    return genreMap.get(genreName);
  });

  return genresIds;
};

export const addBookLists = async () => {
  const parsedBookLists = await Promise.all(
    bookLists.map(async (bookList) => {
      const editionsIds = await getSortedEditionIds(bookList.bookCodes);
      const genresIds = await getGenresIds(bookList.relatedGenresNames);

      return {
        ...bookList,
        books: editionsIds,
        relatedGenres: genresIds,
        bookCodes: undefined,
        relatedGenresNames: undefined,
      };
    }),
  );

  const addedBookLists =
    await bookListModel.BookList.insertMany(parsedBookLists);
  console.log(`${addedBookLists.length} book lists successfully added`);
  return addedBookLists;
};

export const addRatings = async () => {
  const bookCodes = ratings.map((rating) => ({
    [rating.ASIN ? "ASIN" : "ISBN"]: rating.ASIN || rating.ISBN,
  }));

  const books = await editionModel.Edition.find({ $or: bookCodes })
    .select("book ISBN ASIN")
    .lean();

  const booksIds = books.reduce<Record<string, string>>(
    (acc, { book, ISBN, ASIN }) => {
      const key = ISBN || ASIN;
      if (!key) {
        return acc;
      }
      acc[key] = book.toString();
      return acc;
    },
    {},
  );

  const anonymousUserEmail = process.env.ANONYMOUS_USER_EMAIL;
  const anonymousUser = await userModel.User.findOne({
    email: anonymousUserEmail,
  });

  if (!anonymousUser) {
    console.error("Anonymous user not found. No ratings were added.");
    return [];
  }

  const newRatings = ratings.map((rating) => {
    return {
      book: booksIds[rating.ISBN || rating.ASIN || ""],
      score: rating.score,
      user: anonymousUser._id,
    };
  });

  const addedRatings = await ratingModel.Rating.insertMany(newRatings);
  console.log(`${addedRatings.length} ratings successfully added`);
  return addedRatings;
};

export const seedDB = async () => {
  try {
    console.info("Initializing connection with Mongo");
    await initMongo().catch(console.dir);
    await addUsers();
    await addEditions();
    await addBookLists();
    await addRatings();
    console.info("All data has been added");
  } catch (err: unknown) {
    if (err instanceof Error)
      console.error("Process has failed: ", err.message);
  }
};
