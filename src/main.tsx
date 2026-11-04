import './styles/dashboard.css';
import React from 'react';import{createRoot}from'react-dom/client';import{BrowserRouter}from'react-router-dom';import App from './App';import{RoomsProvider}from'./context/RoomsContext';import'./styles/global.css';
// [앱 진입점] Router와 데모 데이터 Provider를 전체 페이지에 적용합니다.
createRoot(document.getElementById('root')!).render(<React.StrictMode><BrowserRouter><RoomsProvider><App/></RoomsProvider></BrowserRouter></React.StrictMode>);
