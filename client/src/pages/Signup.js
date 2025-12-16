import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  MenuItem,
  Tabs,
  Tab,
} from '@mui/material';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

export default function Signup() {
  const [formData, setFormData] = useState({
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    profession_id: '',
    country: '',
    home_province: '',
  });
  const [professions, setProfessions] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [tab, setTab] = useState(0);
  const { signup, verifyAccount } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    fetchProfessions();
  }, []);

  const fetchProfessions = async () => {
    try {
      const response = await axios.get('/api/professions');
      setProfessions(response.data.professions);
    } catch (err) {
      console.error('Failed to fetch professions:', err);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    try {
      await signup({
        [tab === 0 ? 'email' : 'phone']: tab === 0 ? formData.email : formData.phone,
        password: formData.password,
        profession_id: formData.profession_id,
        country: formData.country,
        home_province: formData.home_province,
      });
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Signup failed');
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');

    try {
      await verifyAccount({
        [tab === 0 ? 'email' : 'phone']: tab === 0 ? formData.email : formData.phone,
        code: verificationCode,
      });
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Verification failed');
    }
  };

  if (success) {
    return (
      <Container maxWidth="sm">
        <Box sx={{ mt: 8, mb: 4 }}>
          <Paper elevation={3} sx={{ p: 4 }}>
            <Typography variant="h5" gutterBottom align="center">
              Check your {tab === 0 ? 'email' : 'phone'} for verification code
            </Typography>
            <form onSubmit={handleVerify}>
              <TextField
                fullWidth
                label="Verification Code"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                margin="normal"
                required
                inputProps={{ maxLength: 6 }}
              />
              {error && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {error}
                </Alert>
              )}
              <Button type="submit" fullWidth variant="contained" sx={{ mt: 3 }}>
                Verify Account
              </Button>
            </form>
          </Paper>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm">
      <Box sx={{ mt: 8, mb: 4 }}>
        <Paper elevation={3} sx={{ p: 4 }}>
          <Typography variant="h4" component="h1" gutterBottom align="center">
            Sign Up
          </Typography>

          <Tabs value={tab} onChange={(e, newValue) => setTab(newValue)} sx={{ mb: 2 }}>
            <Tab label="Email" />
            <Tab label="Phone" />
          </Tabs>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleSignup}>
            {tab === 0 ? (
              <TextField
                fullWidth
                label="Email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                margin="normal"
                required
              />
            ) : (
              <TextField
                fullWidth
                label="Phone Number"
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                margin="normal"
                required
              />
            )}

            <TextField
              fullWidth
              label="Password"
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              margin="normal"
              required
            />

            <TextField
              fullWidth
              label="Confirm Password"
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              margin="normal"
              required
            />

            <TextField
              fullWidth
              select
              label="Profession"
              name="profession_id"
              value={formData.profession_id}
              onChange={handleChange}
              margin="normal"
              required
            >
              {professions.map((prof) => (
                <MenuItem key={prof.id} value={prof.id}>
                  {prof.name}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              fullWidth
              label="Country"
              name="country"
              value={formData.country}
              onChange={handleChange}
              margin="normal"
              required
              placeholder="e.g., South Africa, United Kingdom"
            />

            <TextField
              fullWidth
              label="Home Province (Zimbabwe)"
              name="home_province"
              value={formData.home_province}
              onChange={handleChange}
              margin="normal"
              placeholder="e.g., Harare, Bulawayo"
            />

            <Button type="submit" fullWidth variant="contained" sx={{ mt: 3, mb: 2 }}>
              Sign Up
            </Button>

            <Typography align="center">
              Already have an account? <Link to="/login">Login</Link>
            </Typography>
          </form>
        </Paper>
      </Box>
    </Container>
  );
}





