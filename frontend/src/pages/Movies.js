import React, { useState, useEffect } from "react";
import CardGroup from 'react-bootstrap/CardGroup';
import Row from 'react-bootstrap/Row';

import MovieCard from "../components/MovieCard";
import Button from 'react-bootstrap/Button';

export default function App() {
  let [movies, setMovies] = useState([]);
  let [page, setPage] = useState(1);

  const getMovies = async () => {
    try {
      const response = await fetch('http://localhost:3000/movies?page=' + page + '&limit=20', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        },
      });

      const data = await response.json();
      console.log(data)
      setMovies(data);

    } catch (error) {
      console.error('Error:', error);
    }
  }

  useEffect(() => {
    getMovies();
  }, [page]);

  return (
    <div className="container pt-5 pb-5">
      <h2>Movies</h2>
      <CardGroup>
        <Row xs={1} md={2} className="d-flex justify-content-around">
          {movies && movies.map((movie) => {
            return (
              <MovieCard
                key={movie.id}
                {...movie}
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
          disabled={movies.length < 20}
          onClick={() => setPage(page + 1)}>
          Next
        </Button>

      </div>
    </div>
  )
}
