const express = require('express');
const session = require('express-session');
const crypto = require('node:crypto');
const books = require('./router/booksdb');
const app = express();
const users = new Map();

app.use(express.json());
app.use(session({
  secret: crypto.randomBytes(32).toString('hex'),
  resave: false, saveUninitialized: false, cookie: { sameSite: 'strict' }
}));

app.post(['/register', '/customer/login'], (req, res) => {
  const { username, password } = req.body;
  if (typeof username !== 'string' || !/^[a-zA-Z0-9-]{1,40}$/.test(username)
      || typeof password !== 'string' || !password) {
    return res.status(400).json({message: 'Username and password required'});
  }
  const user = users.get(username);
  if (req.path === '/register') {
    if (user) return res.status(409).json({message: 'Username taken'});
    const salt = crypto.randomBytes(16);
    users.set(username, {salt, hash: crypto.scryptSync(password, salt, 32)});
    return res.status(201).json({message: 'User successfully registered'});
  }
  if (!user || !crypto.timingSafeEqual(user.hash, crypto.scryptSync(password, user.salt, 32))) {
    return res.status(401).json({message: 'Invalid credentials'});
  }
  req.session.username = username;
  res.json({message: 'Login successful', username});
});

app.route('/customer/auth/review/:isbn')
  .all((req, res, next) => {
    if (!req.session.username) return res.status(401).json({message: 'Login required'});
    if (!Object.hasOwn(books, req.params.isbn)) return res.status(404).json({message: 'Book not found'});
    next();
  })
  .put((req, res) => {
    const review = req.query.review ?? req.body.review;
    if (typeof review !== 'string' || !review.trim()) return res.status(400).json({message: 'Review required'});
    const reviews = books[req.params.isbn].reviews;
    const updated = Object.hasOwn(reviews, req.session.username);
    reviews[req.session.username] = review.trim();
    res.json({message: updated ? 'Review updated' : 'Review added', reviews});
  })
  .delete((req, res) => {
    const reviews = books[req.params.isbn].reviews;
    if (!Object.hasOwn(reviews, req.session.username)) return res.status(404).json({message: 'Review not found'});
    delete reviews[req.session.username];
    res.json({message: 'Review deleted successfully', reviews});
  });

app.use(require('./router/general').general);
app.listen(5000, '127.0.0.1', () => console.log('Book API ready'));
