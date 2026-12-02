import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import CardGroup from 'react-bootstrap/CardGroup';
import Row from 'react-bootstrap/Row';
import Card from 'react-bootstrap/Card';
import Button from 'react-bootstrap/Button';
import Alert from 'react-bootstrap/Alert';
import Spinner from 'react-bootstrap/Spinner';

// O backend nunca devolve mais de 20 documentos por pedido
const LIMIT = 20;

export default function Users() {
  const [users, setUsers] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Busca a lista paginada dos utilizadores na API sempre que o número da página mudar.
  useEffect(() => {
    const controller = new AbortController();

    const getUsers = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(
          `http://localhost:3000/users?page=${page}&limit=${LIMIT}`,
          { signal: controller.signal }
        );
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || `HTTP ${response.status}`);
        }
        setUsers(data);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message);
        setUsers([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    getUsers();
    // cancela o pedido se a página mudar ou o componente desmontar
    return () => controller.abort();
  }, [page]);

  // a interface da lista de utilizadores: Exibe o estado de erro, carregamento ou a lista de cards dos usuários paginada, além dos botões de navegação "Previous" e "Next" para alternar entre as páginas.
  return (
    <div className="container pt-5 pb-5">
      <Link to="/">&larr; Back to home</Link>

      {loading && (
        <Spinner animation="border" role="status">
          <span className="visually-hidden">Loading...</span>
        </Spinner>
      )}

      {error && (
        <Alert variant="danger">
          Could not load users: {error}
        </Alert>
      )}

      <h2>Users</h2>
      
      {!loading && !error && users.length === 0 && <p>No users found.</p>}

      <CardGroup>
        <Row xs={1} md={2} className="d-flex justify-content-around">
          {users.map((user) => (
            <Card key={user._id} style={{ width: '18rem' }} className="mb-3">
              <Card.Body>
                <Card.Title>{user.nome || 'Unnamed user'}</Card.Title>
                <Card.Text>
                  id: {user.id ?? user._id}
                  <br />
                  reviews: {Array.isArray(user.avaliacoes) ? user.avaliacoes.length : 0}
                </Card.Text>
                <Button as={Link} to={`/user/${user._id}`} variant="outline-primary">
                  Open User
                </Button>
              </Card.Body>
            </Card>
          ))}
        </Row>
      </CardGroup>

      <div className="d-flex justify-content-center align-items-center gap-3 mt-3">
        <Button
          variant="outline-secondary"
          disabled={page === 1 || loading}
          onClick={() => setPage((p) => p - 1)}
        >
          Previous
        </Button>
        <span>Page {page}</span>
        <Button
          variant="outline-secondary"
          disabled={users.length < LIMIT || loading}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
