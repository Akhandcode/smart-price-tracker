import { Routes,Route} from 'react-router-dom';
import Landing from './pages/Landing';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import ProtectedRoute from './components/ProtectedRoute';
import Register from './pages/Register';
import AddProduct from './pages/addProduct';
import Login from './pages/Login';
import ProductDetail from './pages/ProductDetails';
import Trending from './pages/Trending';
import Savings from './pages/Savings';
import PublicProduct from './pages/PublicProduct';
import NotificationSettings from './pages/notificationSettings';
import ProfileSettings from './pages/ProfileSettings';
import ScraperHealth from './pages/ScraperHealth';
import NotFound from './pages/NotFound';

function App() {

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      <Routes >
        <Route element={<Layout/>}>
        <Route path="/" element={<Landing/>}/>
        <Route path='/share/:slug' element={<PublicProduct/>}/>
        <Route path='/register' element={<Register/>}/>
        <Route path="/login" element={<Login/>}/>
        <Route element={<ProtectedRoute/>}>
        <Route path="/dashboard" element={<Dashboard/>}/>
        <Route  path='products/new' element={<AddProduct/>}/>
        <Route path='/products/:id' element={<ProductDetail/>}/>
        <Route path='/trending' element={<Trending/>}/> 
        <Route path='/savings' element={<Savings/>}/>
        <Route path='/settings' element={<ProfileSettings/>}/>
        <Route path='/settings/profile' element={<ProfileSettings/>}/>
        <Route path='/settings/notifications' element={<NotificationSettings/>}/>
        <Route path='/admin/health' element={<ScraperHealth/>}/>
        </Route>

        <Route path="*" element={<NotFound/>}/>

        </Route>
      </Routes>


    </div>
  );
}

export default App;
