import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import Spinner from 'react-bootstrap/Spinner';
import Alert from 'react-bootstrap/Alert';

export default function App() {
  let params = useParams();
  let [movie, setMovie] = useState([]);
  let [reviewScore, setReviewScore] = useState('1');
  let [reviewComment, setReviewComment] = useState('');
  let [isSubmittingReview, setIsSubmittingReview] = useState(false);
  let [reviewError, setReviewError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const getMovie = async (id) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('http://localhost:3000/movies/' + id, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error loading movie');
      }

      console.log(data);
      setMovie(data);

    } catch (error) {
      console.error('Error:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let id = params.id;
    console.log(id);
    getMovie(id);

  }, [params.id]);

  const submitReview = async (event) => {
    event.preventDefault();
    setReviewError(null);

    // 6b07fb66eb394763ae7ebb85 é o id do utilizador teste de reviews, 
    // já que não conseguimos saber o id do utilizador sem logins.
    try {
      const response = await fetch(`http://localhost:3000/users/6b07fb66eb394763ae7ebb85/review/${movie.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          nota: Number(reviewScore),
          comentario: reviewComment
        })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Could not submit the review.');
      }

      setReviewScore('1');
      setReviewComment('');
      setIsSubmittingReview(true);
      await getMovie(params.id);
    } catch (error) {
      console.error('Error:', error);
      setReviewError(error.message);
    }
  };

  return (
    <div className="container pt-5 pb-5">
      <Link to="/movies">&larr; Back to movies</Link>

      {loading && (
        <div>
          <Spinner animation="border" role="status">
            <span className="visually-hidden">Loading...</span>
          </Spinner>
        </div>
      )}

      {error && (
        <Alert variant="danger">
          Could not load movie: {error}
        </Alert>
      )}

      <h2>{movie.titulo}</h2>
      <h4>Details</h4>

      <p><strong>ID:</strong> {movie.id}</p>
      <p><strong>Genre:</strong> {movie.genero}</p>
      <p><strong>Release year:</strong> {movie.ano_lancamento}</p>
      <p><strong>Director:</strong> {movie.realizador}</p>
      <p><strong>Duration:</strong> {movie.duracao_min} min</p>
      <p><strong>Language:</strong> {movie.idioma}</p>
      <p><strong>IMDb rating:</strong> {movie.classificacao_imdb}/10</p>
      <p><strong>Box office:</strong> {movie.bilheteira_milhoes_usd} million USD</p>
      <p><strong>Average score:</strong> {movie.averageScore}/5</p>

      <h4>Review</h4>
      {isSubmittingReview && (
        <Alert variant="success">Review submitted successfully.</Alert>
      )}
      {reviewError && (
        <Alert variant="danger">Could not submit review: {reviewError}</Alert>
      )}
      <form onSubmit={submitReview}>
        <div className="mb-3">
          <label htmlFor="reviewScore" className="form-label">Score (between 1 and 5):</label>
          <input
            type="number"
            id="reviewScore"
            name="reviewScore"
            min="1"
            max="5"
            step="1"
            required
            value={reviewScore}
            onChange={(event) => setReviewScore(event.target.value)}
          /><br></br>
        </div>
        <div className="mb-3">
          <label htmlFor="reviewComment" className="form-label">Review:</label>
          <textarea
            id="reviewComment"
            name="reviewComment"
            className="form-control"
            maxLength="500"
            value={reviewComment}
            onChange={(event) => setReviewComment(event.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={isSubmittingReview}>
          {isSubmittingReview ? 'Review submitted' : 'Submit'}
        </button>
      </form>
    </div>
  )
}
