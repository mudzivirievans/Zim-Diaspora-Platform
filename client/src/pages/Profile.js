import React, { useState } from 'react';
import {
  Container,
  Typography,
  Box,
  Paper,
  TextField,
  Button,
  MenuItem,
  Alert,
} from '@mui/material';
import { useAuth } from '../context/AuthContext';
import { useMutation, useQueryClient } from 'react-query';
import axios from 'axios';

export default function Profile() {
  const { user, fetchUser } = useAuth();
  const [editMode, setEditMode] = useState(false);
  const [profileData, setProfileData] = useState({
    home_province: user?.home_province || '',
    years_abroad: user?.years_abroad || '',
    skills: user?.skills?.join(', ') || '',
    languages: user?.languages?.join(', ') || '',
    profile_visibility: user?.profile_visibility || 'public',
  });
  const [success, setSuccess] = useState(false);
  const queryClient = useQueryClient();

  const updateMutation = useMutation(
    async (data) => {
      const response = await axios.put(`/api/users/${user.id}`, data);
      return response.data;
    },
    {
      onSuccess: () => {
        fetchUser();
        setEditMode(false);
        setSuccess(true);
        setTimeout(() => setSuccess(false), 3000);
      },
    }
  );

  const handleUpdate = () => {
    const data = {
      ...profileData,
      skills: profileData.skills.split(',').map((s) => s.trim()).filter(Boolean),
      languages: profileData.languages.split(',').map((l) => l.trim()).filter(Boolean),
    };
    updateMutation.mutate(data);
  };

  return (
    <Container maxWidth="md">
      <Typography variant="h4" component="h1" gutterBottom>
        My Profile
      </Typography>

      {success && (
        <Alert severity="success" sx={{ mb: 2 }}>
          Profile updated successfully!
        </Alert>
      )}

      <Paper sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
          <Typography variant="h6">Profile Information</Typography>
          <Button
            variant={editMode ? 'outlined' : 'contained'}
            onClick={() => {
              if (editMode) {
                setProfileData({
                  home_province: user?.home_province || '',
                  years_abroad: user?.years_abroad || '',
                  skills: user?.skills?.join(', ') || '',
                  languages: user?.languages?.join(', ') || '',
                  profile_visibility: user?.profile_visibility || 'public',
                });
              }
              setEditMode(!editMode);
            }}
          >
            {editMode ? 'Cancel' : 'Edit'}
          </Button>
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <TextField
            label="Email"
            value={user?.email || ''}
            disabled
            fullWidth
          />
          <TextField
            label="Phone"
            value={user?.phone || ''}
            disabled
            fullWidth
          />
          <TextField
            label="Profession"
            value={user?.profession_name || ''}
            disabled
            fullWidth
          />
          <TextField
            label="Country"
            value={user?.country || ''}
            disabled
            fullWidth
          />
          <TextField
            label="Home Province (Zimbabwe)"
            value={editMode ? profileData.home_province : user?.home_province || ''}
            onChange={(e) => setProfileData({ ...profileData, home_province: e.target.value })}
            disabled={!editMode}
            fullWidth
          />
          <TextField
            label="Years Abroad"
            type="number"
            value={editMode ? profileData.years_abroad : user?.years_abroad || ''}
            onChange={(e) => setProfileData({ ...profileData, years_abroad: e.target.value })}
            disabled={!editMode}
            fullWidth
          />
          <TextField
            label="Skills (comma-separated)"
            value={editMode ? profileData.skills : user?.skills?.join(', ') || ''}
            onChange={(e) => setProfileData({ ...profileData, skills: e.target.value })}
            disabled={!editMode}
            fullWidth
            placeholder="e.g., Nursing, Teaching, IT"
          />
          <TextField
            label="Languages (comma-separated)"
            value={editMode ? profileData.languages : user?.languages?.join(', ') || ''}
            onChange={(e) => setProfileData({ ...profileData, languages: e.target.value })}
            disabled={!editMode}
            fullWidth
            placeholder="e.g., English, Shona, Ndebele"
          />
          <TextField
            select
            label="Profile Visibility"
            value={editMode ? profileData.profile_visibility : user?.profile_visibility || 'public'}
            onChange={(e) => setProfileData({ ...profileData, profile_visibility: e.target.value })}
            disabled={!editMode}
            fullWidth
          >
            <MenuItem value="public">Public</MenuItem>
            <MenuItem value="private">Private</MenuItem>
            <MenuItem value="friends">Friends Only</MenuItem>
          </TextField>

          {editMode && (
            <Button
              variant="contained"
              onClick={handleUpdate}
              sx={{ mt: 2 }}
              disabled={updateMutation.isLoading}
            >
              Save Changes
            </Button>
          )}
        </Box>

        {!user?.verified && (
          <Alert severity="warning" sx={{ mt: 3 }}>
            Your account is not verified. Please submit a verification request to access all features.
          </Alert>
        )}
      </Paper>
    </Container>
  );
}





