import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Grid,
  Card,
  CardContent,
  CardActions,
  Typography,
  Button,
  Box,
} from '@mui/material';
import {
  Forum as ForumIcon,
  Work as WorkIcon,
  Book as BookIcon,
  Emergency as EmergencyIcon,
  Event as EventIcon,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';

const features = [
  {
    title: 'Main Arena',
    description: 'Connect with the community, share experiences, and get support',
    icon: <ForumIcon sx={{ fontSize: 60 }} />,
    path: '/arena',
    color: '#1B5E20',
  },
  {
    title: 'Professional Networks',
    description: 'Join your profession hub for job opportunities and networking',
    icon: <WorkIcon sx={{ fontSize: 60 }} />,
    path: '/professions',
    color: '#1976D2',
  },
  {
    title: 'Survival Guides',
    description: 'Essential information for living in your host country',
    icon: <BookIcon sx={{ fontSize: 60 }} />,
    path: '/guides',
    color: '#F57C00',
  },
  {
    title: 'Emergency Support',
    description: '24/7 crisis response and community assistance',
    icon: <EmergencyIcon sx={{ fontSize: 60 }} />,
    path: '/emergency',
    color: '#D32F2F',
  },
  {
    title: 'Events & Meetups',
    description: 'Find and create community events near you',
    icon: <EventIcon sx={{ fontSize: 60 }} />,
    path: '/events',
    color: '#7B1FA2',
  },
];

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <Container maxWidth="lg">
      <Box sx={{ my: 4 }}>
        <Typography variant="h3" component="h1" gutterBottom align="center">
          Welcome to Zim Diaspora Platform
        </Typography>
        <Typography variant="h6" component="h2" align="center" color="text.secondary" sx={{ mb: 4 }}>
          {user?.verified
            ? 'Your community hub for support, networking, and connection'
            : 'Please verify your account to access all features'}
        </Typography>

        {!user?.verified && (
          <Box sx={{ mb: 4, p: 2, bgcolor: 'warning.light', borderRadius: 2 }}>
            <Typography variant="body1" align="center">
              Your account is not verified. Please verify to post and comment.
            </Typography>
          </Box>
        )}

        <Grid container spacing={4}>
          {features.map((feature) => (
            <Grid item xs={12} sm={6} md={4} key={feature.title}>
              <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                <CardContent sx={{ flexGrow: 1, textAlign: 'center' }}>
                  <Box sx={{ color: feature.color, mb: 2 }}>{feature.icon}</Box>
                  <Typography variant="h5" component="h3" gutterBottom>
                    {feature.title}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {feature.description}
                  </Typography>
                </CardContent>
                <CardActions>
                  <Button
                    size="small"
                    variant="contained"
                    fullWidth
                    onClick={() => navigate(feature.path)}
                    sx={{ bgcolor: feature.color }}
                  >
                    Explore
                  </Button>
                </CardActions>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Box>
    </Container>
  );
}




