const axios = require('axios');
const public_users = require('express').Router();
const books = require('./booksdb');

// Separate source route keeps the Axios calls from calling themselves.
public_users.get('/catalog', (req, res) => res.json(books));
const catalog = 'http://127.0.0.1:5000/catalog';
const options = {timeout: 3000, proxy: false};
const missing = res => res.status(404).json({message: 'No matching books'});
const failed = res => res.status(502).json({message: 'Could not retrieve catalog'});

public_users.get('/', async (req, res) => {
  try {
    const {data} = await axios.get(catalog, options);
    if (!Object.keys(data).length) return missing(res);
    res.json(data);
  } catch (error) {
    failed(res);
  }
});

public_users.get('/isbn/:isbn', async (req, res) => {
  try {
    const {data} = await axios.get(catalog, options);
    if (!Object.hasOwn(data, req.params.isbn)) return missing(res);
    res.json(data[req.params.isbn]);
  } catch (error) {
    failed(res);
  }
});

public_users.get('/author/:author', async (req, res) => {
  try {
    const {data} = await axios.get(catalog, options);
    const author = req.params.author.trim().toLowerCase();
    const matches = Object.entries(data).filter(([, book]) => book.author.toLowerCase() === author);
    if (!matches.length) return missing(res);
    res.json(Object.fromEntries(matches));
  } catch (error) {
    failed(res);
  }
});

public_users.get('/title/:title', async (req, res) => {
  try {
    const {data} = await axios.get(catalog, options);
    const title = req.params.title.trim().toLowerCase();
    const matches = Object.entries(data).filter(([, book]) => book.title.toLowerCase() === title);
    if (!matches.length) return missing(res);
    res.json(Object.fromEntries(matches));
  } catch (error) {
    failed(res);
  }
});

public_users.get('/review/:isbn', (req, res) => {
  if (!Object.hasOwn(books, req.params.isbn)) return missing(res);
  res.json(books[req.params.isbn].reviews);
});
module.exports.general = public_users;
