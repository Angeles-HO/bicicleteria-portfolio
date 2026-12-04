import './footer.scss';
import { Container } from 'react-bootstrap';
import { APP_NAME } from '../../../configs/app.constants';

const Footer = () => {
  return (
    <footer className="app-footer">
      <Container fluid className="app-footer__inner">
        <span>{`© 2026 ${APP_NAME}`}</span>
        <span>Inventario, taller y seguimiento comercial para la tienda.</span>
      </Container>
    </footer>
  );
};

export default Footer;
