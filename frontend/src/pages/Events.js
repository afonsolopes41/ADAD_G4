import React, { useState, useEffect } from "react";
import CardGroup from 'react-bootstrap/CardGroup';
import Row from 'react-bootstrap/Row';

import EventCard from "../components/EventCard";
import Button from 'react-bootstrap/Button';

export default function App() {
  let [events, setEvents] = useState([]);
  let [page, setPage] = useState(1);

  const getEvents = async () => {
    try {
      const response = await fetch('http://localhost:3000/movies?page=' + page + '&limit=20', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        },
      });

      const data = await response.json();
      console.log(data)
      setEvents(data);

    } catch (error) {
      console.error('Error:', error);
    }
  }

  useEffect(() => {
    getEvents();
  }, [page]);

  return (
    <div className="container pt-5 pb-5">
      <h2>Events</h2>
      <CardGroup>
        <Row xs={1} md={2} className="d-flex justify-content-around">
          {events && events.map((event) => {
            return (
              <EventCard
                key={event.id}
                {...event}
              />
            );
          })}
        </Row>
      </CardGroup>
      <div className="d-flex justify-content-center align-items-center gap-3 mt-4">

        <Button
          variant="outline-primary"
          disabled={page === 1}
          onClick={() => setPage(page - 1)}>
          Previous
        </Button>

        <span>Page {page}</span>

        <Button
          variant="outline-primary"
          disabled={events.length < 20}
          onClick={() => setPage(page + 1)}>
          Next
        </Button>

      </div>
    </div>
  )
}
