import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import Alert from 'react-bootstrap/Alert';
import Badge from 'react-bootstrap/Badge';
import ListGroup from 'react-bootstrap/ListGroup';
import Spinner from 'react-bootstrap/Spinner';
import Button from 'react-bootstrap/Button';

export default function User() {
  const { id } = useParams();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const navigate = useNavigate();

  // busca os dados do utilizador na API sempre que o 'id' na URL mudar. 
  useEffect(() => {
    const controller = new AbortController();

    const getUser = async () => {
      setLoading(true);
      setError(null);
      setUser(null);
      try {
        const response = await fetch(`http://localhost:3000/users/${id}`, {
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || `HTTP ${response.status}`);
        }
        setUser(data);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    // limpeza do useEffect: cancela a requisição caso o componente seja desmontado ou o ID da URL mude, e executa o efeito novamente.
    getUser();
    return () => controller.abort();
  }, [id]);

  // Apaga o utilizador (Endpoint 8: DELETE /users/:id) depois de pedir confirmação.
  // Se correr bem, volta à lista de utilizadores; se falhar, mostra o erro na página.
  const deleteUser = async () => {
    const nome = user?.nome || 'this user';
    if (!window.confirm(`Delete ${nome}? This cannot be undone.`)) return;

    setDeleting(true);
    setDeleteError(null);
    try {
      const response = await fetch(`http://localhost:3000/users/${id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}`);
      }
      navigate('/users');
    } catch (err) {
      setDeleteError(err.message);
      setDeleting(false);
    }
  };

  // Campos simples do utilizador 
  const fields = user
    ? Object.entries(user).filter(
        ([key, value]) =>
          key !== 'avaliacoes' && key !== 'top3' && (value === null || typeof value !== 'object')
      )
    : [];
  const top3 = user && Array.isArray(user.top3) ? user.top3 : [];
  const totalReviews = user && Array.isArray(user.avaliacoes) ? user.avaliacoes.length : 0;

  // a interface do usuário: Exibe o estado atual da página (carregando, erro ou os dados completos do utilizador, incluindo seus detalhes e a lista dos 3 principais filmes avaliados).
  return (
    <div className="container pt-5 pb-5">
      <Link to="/users">&larr; Back to users</Link>

      {loading && (
        <div className="mt-4">
          <Spinner animation="border" role="status">
            <span className="visually-hidden">Loading...</span>
          </Spinner>
        </div>
      )}

      {error && (
        <Alert variant="danger" className="mt-4">
          Could not load user: {error}
        </Alert>
      )}

      {user && (
        <>
          <h2 className="mt-3">{user.nome || 'Unnamed user'}</h2>

          {deleteError && (
            <Alert variant="danger" className="mt-3">
              Could not delete user: {deleteError}
            </Alert>
          )}
          <Button
            variant="danger"
            className="mt-2"
            onClick={deleteUser}
            disabled={deleting}
          >
            {deleting ? 'Deleting...' : 'Delete user'}
          </Button>

          <h5 className="mt-4">Details</h5>
          <ListGroup className="mb-4">
            {fields.map(([key, value]) => (
              <ListGroup.Item key={key}>
                <strong>{key}:</strong> {String(value)}
              </ListGroup.Item>
            ))}
            <ListGroup.Item>
              <strong>reviews:</strong> {totalReviews}
            </ListGroup.Item>
          </ListGroup>

          <h5>Top 3 rated movies</h5>
          {top3.length === 0 ? (
            <p className="text-muted">This user has no rated movies yet.</p>
          ) : (
            <ListGroup>
              {top3.map((item) => (
                <ListGroup.Item key={item.filme._id}>
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <strong>{item.filme.titulo}</strong>
                      {item.filme.genero && (
                        <span className="text-muted"> · {item.filme.genero}</span>
                      )}
                      {item.comentario && <div className="small">"{item.comentario}"</div>}
                      <div className="small text-muted">{item.data}</div>
                    </div>
                    <Badge bg="primary">{item.nota} / 5</Badge>
                  </div>
                </ListGroup.Item>
              ))}
            </ListGroup>
          )}
        </>
      )}
    </div>
  );
}