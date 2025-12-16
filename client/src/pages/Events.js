import React, { useState } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Chip,
} from '@mui/material';
import { Event as EventIcon } from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from 'react-query';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { format, formatDistanceToNow } from 'date-fns';

export default function Events() {
  const [createDialog, setCreateDialog] = useState(false);
  const [eventData, setEventData] = useState({
    title: '',
    description: '',
    event_date: '',
    location: '',
    category: 'social',
  });
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: eventsData } = useQuery('events', async () => {
    const response = await axios.get('/api/events', { params: { upcoming: 'true' } });
    return response.data;
  });

  const createEventMutation = useMutation(
    async (data) => {
      const response = await axios.post('/api/events', data);
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('events');
        setCreateDialog(false);
        setEventData({
          title: '',
          description: '',
          event_date: '',
          location: '',
          category: 'social',
        });
      },
    }
  );

  const rsvpMutation = useMutation(
    async ({ eventId, status }) => {
      const response = await axios.post(`/api/events/${eventId}/rsvp`, { status });
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('events');
      },
    }
  );

  const handleCreateEvent = () => {
    if (!eventData.title.trim() || !eventData.event_date || !eventData.location.trim()) return;
    createEventMutation.mutate(eventData);
  };

  return (
    <Container maxWidth="md">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h4" component="h1">
          Events & Meetups
        </Typography>
        {user?.verified && (
          <Button variant="contained" onClick={() => setCreateDialog(true)}>
            Create Event
          </Button>
        )}
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {eventsData?.events?.map((event) => (
          <Card key={event.id}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="h6">{event.title}</Typography>
                <Chip label={event.category} size="small" />
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                <EventIcon sx={{ fontSize: 16, verticalAlign: 'middle', mr: 0.5 }} />
                {format(new Date(event.event_date), 'PPP p')}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                📍 {event.location} • {event.country}
              </Typography>
              {event.description && (
                <Typography variant="body1" sx={{ mb: 2, whiteSpace: 'pre-wrap' }}>
                  {event.description}
                </Typography>
              )}
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <Typography variant="body2" color="text.secondary">
                  {event.rsvp_count} going
                </Typography>
                {!event.is_rsvped && (
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => rsvpMutation.mutate({ eventId: event.id, status: 'going' })}
                  >
                    RSVP
                  </Button>
                )}
                {event.is_rsvped && (
                  <Chip label="You're Going" color="primary" size="small" />
                )}
              </Box>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Dialog open={createDialog} onClose={() => setCreateDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Create Event</DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Event Title"
            value={eventData.title}
            onChange={(e) => setEventData({ ...eventData, title: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Description"
            value={eventData.description}
            onChange={(e) => setEventData({ ...eventData, description: e.target.value })}
            margin="normal"
          />
          <TextField
            fullWidth
            type="datetime-local"
            label="Event Date & Time"
            value={eventData.event_date}
            onChange={(e) => setEventData({ ...eventData, event_date: e.target.value })}
            margin="normal"
            required
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            fullWidth
            label="Location"
            value={eventData.location}
            onChange={(e) => setEventData({ ...eventData, location: e.target.value })}
            margin="normal"
            required
          />
          <TextField
            fullWidth
            select
            label="Category"
            value={eventData.category}
            onChange={(e) => setEventData({ ...eventData, category: e.target.value })}
            margin="normal"
          >
            <MenuItem value="social">Social</MenuItem>
            <MenuItem value="professional">Professional</MenuItem>
            <MenuItem value="cultural">Cultural</MenuItem>
            <MenuItem value="religious">Religious</MenuItem>
            <MenuItem value="sports">Sports</MenuItem>
            <MenuItem value="other">Other</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateDialog(false)}>Cancel</Button>
          <Button
            onClick={handleCreateEvent}
            variant="contained"
            disabled={
              !eventData.title.trim() || !eventData.event_date || !eventData.location.trim()
            }
          >
            Create Event
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}





