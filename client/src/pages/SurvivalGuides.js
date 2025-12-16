import React, { useState } from 'react';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { useQuery } from 'react-query';
import axios from 'axios';

export default function SurvivalGuides() {
  const [selectedCountry, setSelectedCountry] = useState('');

  const { data: countriesData } = useQuery('guide-countries', async () => {
    const response = await axios.get('/api/guides/countries');
    return response.data;
  });

  const { data: guidesData } = useQuery(
    ['guides', selectedCountry],
    async () => {
      const response = await axios.get('/api/guides', {
        params: selectedCountry ? { country: selectedCountry } : {},
      });
      return response.data;
    }
  );

  return (
    <Container maxWidth="lg">
      <Typography variant="h4" component="h1" gutterBottom>
        Survival Guides
      </Typography>

      <Box sx={{ mb: 3 }}>
        <FormControl sx={{ minWidth: 200 }}>
          <InputLabel>Filter by Country</InputLabel>
          <Select
            value={selectedCountry}
            onChange={(e) => setSelectedCountry(e.target.value)}
            label="Filter by Country"
          >
            <MenuItem value="">All Countries</MenuItem>
            {countriesData?.countries?.map((country) => (
              <MenuItem key={country.id} value={country.name}>
                {country.name} ({country.guide_count} guides)
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      <Box>
        {guidesData?.guides &&
          Object.entries(guidesData.guides).map(([country, categories]) => (
            <Card key={country} sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h5" gutterBottom>
                  {country}
                </Typography>
                {Object.entries(categories).map(([category, guides]) => (
                  <Accordion key={category} sx={{ mt: 1 }}>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                      <Typography variant="h6">{category}</Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                      {guides.map((guide) => (
                        <Box key={guide.id} sx={{ mb: 2 }}>
                          <Typography variant="subtitle1" gutterBottom>
                            {guide.title}
                          </Typography>
                          <Typography
                            variant="body2"
                            sx={{ whiteSpace: 'pre-wrap' }}
                          >
                            {guide.content}
                          </Typography>
                        </Box>
                      ))}
                    </AccordionDetails>
                  </Accordion>
                ))}
              </CardContent>
            </Card>
          ))}
      </Box>
    </Container>
  );
}





