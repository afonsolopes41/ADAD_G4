import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";

export default function User() {
  const { id } = useParams();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    async function getUser() {
      setLoading(true);
      setError(null);
      setUser(null);
      try {
        const answer = await fetch(`http://localhost:3000/users/${id}`);
        const data = await answer.json();
        if (!answer.ok) {
          throw new Error(data.error || "Request failed");
        }
        setUser(data);
      } catch (err) {
        setError(err.message);
      }
      setLoading(false);
    }

    getUser();
  }, [id]);

  async function deleteUser() {
    const nome = user?.nome || "this user";
    if (!window.confirm(`Delete ${nome}? This cannot be undone.`)) {
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    try {
      const answer = await fetch(`http://localhost:3000/users/${id}`, {
        method: "DELETE",
      });
      const data = await answer.json();
      if (!answer.ok) {
        throw new Error(data.error || "Request failed");
      }
      navigate("/users");
    } catch (err) {
      setDeleteError(err.message);
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="container pt-5">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container pt-5">
        <Link to="/users">&larr; Back to users</Link>
        <div className="alert alert-danger mt-3">Could not load user: {error}</div>
      </div>
    );
  }

  const reviews = user.avaliacoes ? user.avaliacoes.length : 0;

  const details = [];
  for (const key in user) {
    if (typeof user[key] !== "object") {
      details.push(
        <li className="list-group-item" key={key}>
          <strong>{key}:</strong> {String(user[key])}
        </li>
      );
    }
  }

  const top3 = user.top3.map((item) => {

    let genre = null;
    if (item.filme.genero) {
      genre = <span className="text-muted"> · {item.filme.genero}</span>;
    }
    let comments = null;
    if (item.comentario) {
      comments = <div className="small">"{item.comentario}"</div>;
    }

    return (
      <li className="list-group-item" key={item.filme._id}>
        <div className="d-flex justify-content-between">
          <div>
            <strong>{item.filme.titulo}</strong>
            {genre}
            {comments}
            <div className="small text-muted">{item.data}</div>
          </div>
          <span className="badge bg-primary align-self-start">{item.nota} / 5</span>
        </div>
      </li>
    );
  });

  let top3Field = <p className="text-muted">This user has no rated movies.</p>;
  if (user.top3.length > 0) {
    top3Field = <ul className="list-group">{top3}</ul>;
  }

  let deleteMsg = null;
  if (deleteError) {
    deleteMsg = <div className="alert alert-danger mt-3">Could not delete user: {deleteError}</div>;
  }

  return (
    <div className="container pt-5 pb-5">
      <Link to="/users">&larr; Back to users</Link>

      <h2 className="mt-3">{user.nome || "Unnamed user"}</h2>

      {deleteMsg}
      <button className="btn btn-danger" onClick={deleteUser} disabled={deleting}>
        {deleting ? "Deleting..." : "Delete user"}
      </button>

      <h5 className="mt-4">Details</h5>
      <ul className="list-group mb-4">
        {details}
        <li className="list-group-item">
          <strong>reviews:</strong> {reviews}
        </li>
      </ul>

      <h5>Top 3 rated movies</h5>
      {top3Field}
    </div>
  );
}
