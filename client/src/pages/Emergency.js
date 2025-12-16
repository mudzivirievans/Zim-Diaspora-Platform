import React, { useState } from 'react';
import {
  Container,
  Typography,
  Box,
  Button,
  Card,
  CardContent,
  TextField,
  MenuItem,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import { Emergency as EmergencyIcon } from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from 'react-query';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { formatDistanceToNow } from 'date-fns';

export default function Emergency() {
  const [sosDialog, setSosDialog] = useState(false);
  const [sosData, setSosData] = useState({
    alert_type: '',
    description: '',
    location_text: '',
  });
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: alertsData } = useQuery('emergency-alerts', async () => {
    const response = await axios.get('/api/emergency/alerts');
    return response.data;
  });

  const sosMutation = useMutation(
    async (data) => {
      const response = await axios.post('/api/emergency/sos', data);
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('emergency-alerts');
        setSosDialog(false);
        setSosData({ alert_type: '', description: '', location_text: '' });
      },
    }
  );

  const respondMutation = useMutation(
    async (alertId) => {
      const response = await axios.post(`/api/emergency/alerts/${alertId}/respond`);
      return response.data;
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries('emergency-alerts');
      },
    }
  );

  const handleSOS = () => {
    if (!sosData.alert_type || !sosData.description.trim()) return;
    sosMutation.mutate(sosData);
  };

  return (
    <Container maxWidth="md">
      <Typography variant="h4" component="h1" gutterBottom>
        Emergency Support Network
      </Typography>

      <Box sx={{ my: 4, textAlign: 'center' }}>
        <Button
          variant="contained"
          color="error"
          size="large"
          startIcon={<EmergencyIcon />}
          onClick={() => setSosDialog(true)}
          sx={{ fontSize: '1.2rem', py: 2, px: 4 }}
        >
          SOS - Emergency Alert
        </Button>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          Use this button only in genuine emergencies. Help will be notified immediately.
        </Typography>
      </Box>

      <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
        Active Emergency Alerts
      </Typography>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
        {alertsData?.alerts?.map((alert) => (
          <Card key={alert.id}>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                <Typography variant="h6" color="error">
                  {alert.alert_type.replace('_', ' ').toUpperCase()}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                {alert.location_text || alert.country}
              </Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>
                {alert.description}
              </Typography>
              <Button
                variant="outlined"
                color="primary"
                onClick={() => respondMutation.mutate(alert.id)}
              >
                I Can Help
              </Button>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Dialog open={sosDialog} onClose={() => setSosDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Emergency SOS Alert</DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mb: 2 }}>
            Only use this for genuine emergencies. False alerts may result in account restrictions.
          </Alert>
          <TextField
            fullWidth
            select
            label="Emergency Type"
            value={sosData.alert_type}
            onChange={(e) => setSosData({ ...sosData, alert_type: e.target.value })}
            margin="normal"
            required
          >
            <MenuItem value="medical">Medical Emergency</MenuItem>
            <MenuItem value="legal">Legal Trouble</MenuItem>
            <MenuItem value="safety">Safety Threat</MenuItem>
            <MenuItem value="mental_health">Mental Health Crisis</MenuItem>
            <MenuItem value="accident">Accident/Injury</MenuItem>
            <MenuItem value="domestic_violence">Domestic Violence</MenuItem>
            <MenuItem value="missing_person">Missing Person</MenuItem>
          </TextField>
          <TextField
            fullWidth
            label="Location"
            value={sosData.location_text}
            onChange={(e) => setSosData({ ...sosData, location_text: e.target.value })}
            margin="normal"
            placeholder="City, Address, or Landmark"
          />
          <TextField
            fullWidth
            multiline
            rows={4}
            label="Description"
            value={sosData.description}
            onChange={(e) => setSosData({ ...sosData, description: e.target.value })}
            margin="normal"
            required
            placeholder="Describe the emergency situation..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSosDialog(false)}>Cancel</Button>
          <Button
            onClick={handleSOS}
            variant="contained"
            color="error"
            disabled={!sosData.alert_type || !sosData.description.trim()}
          >
            Send SOS Alert
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}




