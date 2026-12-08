import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Customer from '../models/Customer.js';

function publicCustomer(customer) {
  return {
    id: customer._id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    role: customer.role,
  };
}

export async function register(req, res) {
  const { name, email, password, phone } = req.body || {};
  if (!name?.trim() || !email?.trim() || typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({
      success: false,
      message: 'Name, email, and a password of at least eight characters are required.',
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const customer = await Customer.create({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password: passwordHash,
    phone,
    role: 'customer',
  });
  return res.status(201).json({
    success: true,
    message: 'Customer registered successfully.',
    customer: publicCustomer(customer),
  });
}

export async function login(req, res) {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  const customer = await Customer.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!customer || !(await bcrypt.compare(password, customer.password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  const token = jwt.sign(
    { id: customer._id.toString(), role: customer.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' },
  );
  return res.status(200).json({ success: true, token, customer: publicCustomer(customer) });
}
