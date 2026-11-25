import Button from 'react-bootstrap/Button';
import Card from 'react-bootstrap/Card';
import { Link } from 'react-router-dom';

function UserCard({ user }) {
  const reviews = Array.isArray(user.avaliacoes) ? user.avaliacoes.length : 0; //guarda a quantidade de avaliações

  return ( //mostra o nome do utilizador,o id do utilizador, tanto o id ou o _id, e a quantidade de reviews. Também é inserido um botão para redirecionar para a página do utilizador e as suas informações
    <Card style={{ width: '18rem' }} className="mb-3">
      <Card.Body>
        <Card.Title>{user.nome || 'Unnamed user'}</Card.Title>     
        <Card.Text>
          id: {user.id ?? user._id}
          <br />
          reviews: {reviews}
        </Card.Text>
        <Button as={Link} to={`/user/${user._id}`} variant="outline-primary">
          Open User
        </Button>
      </Card.Body>
    </Card>
  );
}

export default UserCard;