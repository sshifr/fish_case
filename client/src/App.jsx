import { Routes, Route, Link, useNavigate } from 'react-router-dom';
import { AppBar, Toolbar, Typography, Button, Container, Box, TextField, Paper, Alert, Tabs, Tab, MenuItem } from '@mui/material';
import { useState, useEffect, useRef } from 'react';
import api from './api';
import { Card, CardContent, CardActions, CardMedia, Grid, CircularProgress } from '@mui/material';
import { List, ListItem, ListItemText, ListItemAvatar, Avatar, IconButton, Tooltip } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import { useParams, useLocation } from 'react-router-dom';
import { alpha } from '@mui/material/styles';

function CaseOpenAnimation({ items, winningItem, finishIndex, onFinish }) {
  const [scrollPosition, setScrollPosition] = useState(0);
  const [rolling, setRolling] = useState(true);
  const intervalRef = useRef();
  const audioRef = useRef();

  useEffect(() => {
    // Длительность анимации в миллисекундах (10 секунд)
    const animationDuration = 10000;
    const startTime = Date.now();
    
    // Ширина одного предмета в пикселях
    const itemWidth = 120;
    // Количество предметов для прокрутки
    const totalItems = items.length;
    
    // Рассчитываем конечную позицию прокрутки
    const targetPosition = finishIndex * itemWidth;
    
    // Начальная скорость прокрутки (пикселей в секунду)
    const initialSpeed = 2000; // 2000px/s
    let currentSpeed = initialSpeed;

    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play();
    }

    function animate() {
      const elapsed = Date.now() - startTime;
      const progress = elapsed / animationDuration;
      
      // Если прошло 10 секунд - останавливаемся
      if (progress >= 1) {
        setScrollPosition(targetPosition);
        setRolling(false);
        if (intervalRef.current) clearTimeout(intervalRef.current);
        if (audioRef.current) audioRef.current.pause();
        setTimeout(onFinish, 1000);
        return;
      }
      
      // Рассчитываем текущую позицию с замедлением
      let currentPosition;
      if (progress < 0.7) {
        // Первые 70% времени - равномерная прокрутка
        currentPosition = initialSpeed * elapsed / 1000;
      } else {
        // Последние 30% времени - плавное замедление
        const slowProgress = (progress - 0.7) / 0.3;
        const easeOut = 1 - Math.pow(1 - slowProgress, 3); // Кубическая функция замедления
        currentPosition = initialSpeed * 0.7 * animationDuration / 1000 + 
                         (targetPosition - initialSpeed * 0.7 * animationDuration / 1000) * easeOut;
      }
      
      setScrollPosition(currentPosition);
      
      // Продолжаем анимацию
      intervalRef.current = requestAnimationFrame(animate);
    }
    
    animate();

    return () => {
      if (intervalRef.current) cancelAnimationFrame(intervalRef.current);
      if (audioRef.current) audioRef.current.pause();
    };
    // eslint-disable-next-line
  }, []);

  return (
    <Box sx={{ mt: 3, textAlign: 'center' }}>
      <audio ref={audioRef} src="/case-roll.mp3" preload="auto" />
      <Typography variant="h6" className="text-white" sx={{ fontFamily: '"Druk Text Cyr", sans-serif' }}>Открытие кейса...</Typography>
      
      {/* Контейнер для горизонтальной ленты */}
      <Box sx={{ 
        position: 'relative',
        width: '100%',
        height: 140,
        overflow: 'hidden',
        mt: 2,
        background: 'linear-gradient(90deg, rgba(0,0,0,0.3) 0%, transparent 20%, transparent 80%, rgba(0,0,0,0.3) 100%)',
        borderRadius: 2
      }}>
        {/* Риска (указатель) */}
        <Box sx={{
          position: 'absolute',
          top: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 4,
          height: '100%',
          background: 'linear-gradient(180deg, #ff6b35 0%, #ff8c42 50%, #ff6b35 100%)',
          zIndex: 10,
          boxShadow: '0 0 20px #ff6b35',
          borderRadius: 2
        }} />
        
        {/* Горизонтальная лента с предметами */}
        <Box sx={{
          display: 'flex',
          transform: `translateX(-${scrollPosition}px)`,
          transition: rolling ? 'none' : 'transform 0.5s ease-out',
          width: 'max-content'
        }}>
          {items.map((item, index) => (
            <Box key={index} sx={{
              width: 120,
              height: 120,
              mx: 1,
              p: 1,
              border: '2px solid #333',
              borderRadius: 2,
              background: '#fff',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              minWidth: 120
            }}>
              <img 
                src={item.image_url} 
                alt={item.name} 
                style={{ 
                  width: 60, 
                  height: 60, 
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))'
                }} 
              />
              <Typography 
                fontSize={10} 
                sx={{ 
                  color: '#fff', 
                  textAlign: 'center',
                  mt: 0.5,
                  textShadow: '0 1px 2px rgba(0,0,0,0.8)',
                  fontWeight: 'bold'
                }}
              >
                {item.name}
              </Typography>
              <Typography 
                fontSize={8} 
                sx={{ 
                  color: getRarityColor(item.rarity),
                  textAlign: 'center',
                  fontWeight: 'bold',
                  textShadow: '0 1px 2px rgba(0,0,0,0.8)'
                }}
              >
                {item.rarity}
              </Typography>
            </Box>
          ))}
        </Box>
      </Box>
      
      {!rolling && (
        <Alert severity="success" className="glow-win fade-in" sx={{ mt: 3 }}>
          Поздравляем! Вам выпал предмет: <b>{winningItem.name}</b> (редкость: {winningItem.rarity})
        </Alert>
      )}
    </Box>
  );
}

// Функция для получения цвета редкости
function getRarityColor(rarity) {
  switch (rarity?.toLowerCase()) {
    case 'common': return '#b0b0b0';
    case 'rare': return '#4fc3f7';
    case 'epic': return '#ab47bc';
    case 'legendary': return '#ffd700';
    default: return '#b0b0b0';
  }
}

// Компонент салюта (конфетти)
function ConfettiExplosion({ trigger }) {
  const canvasRef = useRef();
  useEffect(() => {
    if (!trigger) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width = 320;
    const H = canvas.height = 220;
    const colors = ['#ffd700', '#7f5af0', '#00cfff', '#ff6b35', '#ab47bc', '#fff'];
    const particles = Array.from({ length: 48 }, () => ({
      x: W / 2,
      y: H / 2 + 30,
      r: 6 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      angle: Math.random() * 2 * Math.PI,
      speed: 3 + Math.random() * 4,
      alpha: 1 + Math.random() * 0.2,
      gravity: 0.18 + Math.random() * 0.08,
      spin: (Math.random() - 0.5) * 0.2
    }));
    let frame = 0;
    function draw() {
      ctx.clearRect(0, 0, W, H);
      for (const p of particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle + frame * p.spin);
        ctx.beginPath();
        ctx.arc(0, 0, p.r, 0, 2 * Math.PI);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.restore();
        // Update
        p.x += Math.cos(p.angle) * p.speed;
        p.y += Math.sin(p.angle) * p.speed + p.gravity * frame * 0.1;
        p.alpha -= 0.012 + Math.random() * 0.008;
      }
      frame++;
      if (frame < 90) requestAnimationFrame(draw);
    }
    draw();
  }, [trigger]);
  return (
    <canvas ref={canvasRef} style={{ position: 'absolute', left: '50%', top: 0, transform: 'translateX(-50%)', pointerEvents: 'none', zIndex: 300 }} width={320} height={220} />
  );
}

function CasePage({ user, setUser }) {
  const { id } = useParams();
  const [kase, setKase] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openLoading, setOpenLoading] = useState(false);
  const [openResult, setOpenResult] = useState(null);
  const [animationItems, setAnimationItems] = useState(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get(`/cases/${id}`),
      api.get('/items')
    ]).then(([kaseRes, itemsRes]) => {
      setKase(kaseRes.data);
      setItems(itemsRes.data.filter(i => i.case_id == id));
    }).catch(() => setError('Ошибка загрузки кейса')).finally(() => setLoading(false));
  }, [id]);

  const handleOpenCase = async () => {
    setOpenLoading(true);
    setOpenResult(null);
    setAnimationItems(null);
    try {
      // Открываем кейс (получаем выигрыш)
      const res = await api.post(`/cases/${id}/open`);
      setOpenResult({
        ...res.data.item,
        user_item_id: res.data.userItem?.id
      });
      
      // Формируем массив для анимации
      let animItems = [];
      
      // Создаем длинную ленту, повторяя предметы для бесконечного эффекта
      const baseItems = [...items];
      for (let i = 0; i < 100; i++) {
        // Перемешиваем базовые предметы для разнообразия
        const shuffled = [...baseItems].sort(() => Math.random() - 0.5);
        animItems = animItems.concat(shuffled);
      }
      
      // Вставляем выигрышный предмет на позицию, которая окажется по центру (третья из 5 видимых)
      // Риска показывает на третий элемент (индекс 2), поэтому выигрыш должен быть там
      const centerPosition = animItems.length - 3; // Третья позиция из 5 видимых
      animItems[centerPosition] = res.data.item;
      
      setAnimationItems({ 
        items: animItems, 
        winningItem: res.data.item, 
        finishIndex: centerPosition 
      });
      
      // Обновляем баланс пользователя
      const me = await api.get('/auth/me');
      setUser(me.data);
    } catch (e) {
      setError(e.response?.data?.error || 'Ошибка открытия кейса');
      setOpenLoading(false);
    }
  };

  const handleAnimationFinish = () => {
    setOpenLoading(false);
  };

  // Функция продажи последнего выигранного предмета
  const handleSellLastWonItem = async () => {
    if (!openResult?.user_item_id) return;
    try {
      await api.post(`/user_items/${openResult.user_item_id}/sell`);
      const me = await api.get('/auth/me');
      setUser(me.data);
      setOpenResult(null);
    } catch (e) {
      setError(e.response?.data?.error || 'Ошибка продажи');
    }
  };

  if (loading) return <CircularProgress sx={{ mt: 4 }} />;
  if (error) return <Alert severity="error" sx={{ mt: 4 }}>{error}</Alert>;
  if (!kase) return null;

  return (
    <Container>
      <Typography variant="h4" gutterBottom className="text-white" sx={{ fontFamily: '"Druk Text Cyr", sans-serif' }}>{kase.name}</Typography>
      {kase.image_url && <img src={kase.image_url} alt={kase.name} style={{ maxWidth: 300, borderRadius: 8, marginBottom: 16 }} />}
      <Typography className="text-white">Цена: {kase.price}</Typography>
      {/* Кнопка и анимация сразу под ценой */}
      <Box sx={{ my: 2 }}>
        {user ? (
          <Button variant="contained" disabled={user.balance < kase.price || openLoading} onClick={handleOpenCase} className="neon text-white" sx={{ fontWeight: 600, background: 'linear-gradient(90deg,#7f5af0,#00cfff)', color: '#fff', boxShadow: '0 0 8px #7f5af0', borderRadius: 2, fontFamily: '"Druk Text Cyr", sans-serif' }}>
            Открыть кейс за {kase.price}
          </Button>
        ) : (
          <Button variant="contained" component={Link} to="/auth" sx={{ fontFamily: '"Druk Text Cyr", sans-serif' }}>Войти</Button>
        )}
        {openLoading && animationItems && (
          <CaseOpenAnimation 
            items={animationItems.items} 
            winningItem={animationItems.winningItem} 
            finishIndex={animationItems.finishIndex}
            onFinish={handleAnimationFinish} 
          />
        )}

        {openResult && !openLoading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3, zIndex: 200, position: 'relative', flexDirection: 'column', alignItems: 'center' }}>
            {/* Салют */}
            <ConfettiExplosion trigger={!!openResult} />
            <Card className="fade-in" sx={{ minWidth: 220, maxWidth: 280, p: 2, background: '#18122Bcc', border: '2px solid #7f5af0', zIndex: 200 }}>
              {openResult.image_url && <CardMedia component="img" height="120" image={openResult.image_url} alt={openResult.name} />}
              <CardContent>
                <Typography variant="h6" align="center" className="text-white" sx={{ fontFamily: '"Druk Text Cyr", sans-serif' }}>{openResult.name}</Typography>
                <Typography align="center" className="text-white" fontSize={14}>{openResult.type}, {openResult.rarity}</Typography>
              </CardContent>
            </Card>
            {/* Кнопки после выигрыша */}
            <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
              <Button 
                variant="contained" 
                color="primary" 
                onClick={handleOpenCase} 
                sx={{
                  fontFamily: '"Druk Text Cyr", sans-serif',
                  fontWeight: 700,
                  fontSize: '1.05rem',
                  px: 4,
                  py: 1.2,
                  background: 'linear-gradient(90deg, #7f5af0 0%, #00cfff 100%)',
                  boxShadow: '0 0 16px 2px #7f5af0, 0 0 32px 4px #00cfff44',
                  borderRadius: 3,
                  letterSpacing: 1,
                  textTransform: 'uppercase',
                  transition: 'all 0.25s',
                  '&:hover': {
                    background: 'linear-gradient(90deg, #00cfff 0%, #7f5af0 100%)',
                    boxShadow: '0 0 32px 8px #7f5af0, 0 0 64px 16px #00cfff88',
                    transform: 'translateY(-2px) scale(1.04)'
                  }
                }}
              >
                Открыть еще
              </Button>
              <Button 
                variant="outlined" 
                color="warning" 
                onClick={handleSellLastWonItem} 
                sx={{
                  fontFamily: '"Druk Text Cyr", sans-serif',
                  fontWeight: 700,
                  fontSize: '1.05rem',
                  px: 4,
                  py: 1.2,
                  border: '2px solid #ffd700',
                  color: '#ffd700',
                  background: 'rgba(255,255,255,0.03)',
                  borderRadius: 3,
                  letterSpacing: 1,
                  textTransform: 'uppercase',
                  boxShadow: '0 0 12px 2px #ffd70044',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                  transition: 'all 0.25s',
                  '&:hover': {
                    background: 'linear-gradient(90deg, #fffbe6 0%, #fff9c4 100%)',
                    color: '#18122B',
                    border: '2px solid #ffd700',
                    boxShadow: '0 0 32px 8px #ffd70088',
                    transform: 'translateY(-2px) scale(1.04)'
                  }
                }}
                startIcon={
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="12" cy="12" r="10" fill="#ffd700" stroke="#ffb300" strokeWidth="2"/>
                    <text x="12" y="16" textAnchor="middle" fontSize="13" fontWeight="bold" fill="#fff">₽</text>
                  </svg>
                }
              >
                Продать
              </Button>
            </Box>
          </Box>
        )}
        {openResult && !openLoading && (
          <Alert severity="success" className="fade-in" sx={{ mt: 3, zIndex: 100, position: 'relative', background: '#fff', color: '#18122B', fontWeight: 600 }}>
            Поздравляем! Вам выпал предмет: <b>{openResult.name}</b> (редкость: {openResult.rarity})
          </Alert>
        )}
      </Box>
      <Typography variant="h6" sx={{ mt: 2, fontFamily: '"Druk Text Cyr", sans-serif' }} className="text-white">Содержимое кейса:</Typography>
      <Grid container spacing={2} sx={{ mb: 2 }}>
        {items.map((item, idx) => (
          <Grid key={item.id}>
            <Card 
              className="neon fade-in" 
              style={{ animationDelay: `${idx * 0.06}s`, width: 180, height: 220, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start' }}
              sx={{
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                '&:hover': {
                  transform: 'translateY(-5px) scale(1.02)',
                  boxShadow: `0 10px 25px ${getRarityColor(item.rarity)}40, 0 0 20px ${getRarityColor(item.rarity)}60`,
                  border: `2px solid ${getRarityColor(item.rarity)}`,
                  '& .rarity-text': {
                    color: getRarityColor(item.rarity),
                    fontWeight: 'bold',
                    textShadow: `0 0 10px ${getRarityColor(item.rarity)}`
                  }
                }
              }}
            >
              {item.image_url && <CardMedia component="img" image={item.image_url} alt={item.name} sx={{ height: 100, width: '100%', objectFit: 'contain', mt: 2 }} />}
              <CardContent sx={{ p: 1, flexGrow: 1, width: '100%' }}>
                <Typography variant="subtitle1" align="center">{item.name}</Typography>
                <Typography 
                  fontSize={12} 
                  color="text.secondary" 
                  align="center" 
                  className="rarity-text"
                  sx={{ transition: 'all 0.3s ease' }}
                >
                  {item.type}, {item.rarity}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}

function CasesPage({ user, setUser }) {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/cases').then(res => setCases(res.data)).catch(() => setError('Ошибка загрузки кейсов')).finally(() => setLoading(false));
  }, []);

  if (loading) return <CircularProgress sx={{ mt: 4 }} />;
  if (error) return <Alert severity="error" sx={{ mt: 4 }}>{error}</Alert>;

  return (
    <Container>
      <Typography variant="h4" gutterBottom className="text-white" sx={{ fontFamily: '"Druk Text Cyr", sans-serif' }}>Кейсы</Typography>
      <Grid container spacing={3}>
        {cases.map((kase, idx) => (
          <Grid key={kase.id}>
            <Card 
              className="fade-in" 
              style={{ animationDelay: `${idx * 0.1}s` }} 
              sx={{ 
                cursor: 'pointer', 
                minWidth: 300, 
                maxWidth: 300,
                minHeight: 340,
                maxHeight: 340,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-start',
                alignItems: 'stretch',
                background: 'linear-gradient(135deg, rgba(127, 90, 240, 0.1) 0%, rgba(0, 207, 255, 0.1) 100%)',
                border: '2px solid transparent',
                borderRadius: 3,
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.4s ease',
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: 'linear-gradient(45deg, #7f5af0, #00cfff, #ff4ecd, #7f5af0)',
                  backgroundSize: '400% 400%',
                  opacity: 0,
                  transition: 'opacity 0.4s ease',
                  zIndex: -1,
                  animation: 'gradientShift 3s ease infinite'
                },
                '&:hover': {
                  transform: 'translateY(-8px) scale(1.02)',
                  border: '2px solid #7f5af0',
                  boxShadow: '0 20px 40px rgba(127, 90, 240, 0.3), 0 0 60px rgba(0, 207, 255, 0.2)',
                  '&::before': {
                    opacity: 0.1
                  },
                  '& .case-image': {
                    transform: 'scale(1.1)'
                  },
                  '& .case-price': {
                    background: 'linear-gradient(45deg, #7f5af0, #00cfff)',
                    color: '#fff'
                  }
                }
              }} 
              onClick={() => navigate(`/case/${kase.id}`)}
            >
              {/* Декоративные элементы */}
              <Box sx={{
                position: 'absolute',
                top: 10,
                right: 10,
                width: 20,
                height: 20,
                background: 'linear-gradient(45deg, #ffd700, #ff6b35)',
                borderRadius: '50%',
                opacity: 0.8,
                animation: 'pulse 2s infinite'
              }} />
              
              <Box sx={{
                position: 'absolute',
                bottom: 10,
                left: 10,
                width: 15,
                height: 15,
                background: 'linear-gradient(45deg, #4fc3f7, #ab47bc)',
                borderRadius: '50%',
                opacity: 0.6,
                animation: 'pulse 2s infinite 1s'
              }} />

              {/* Изображение кейса */}
              <Box sx={{ position: 'relative', overflow: 'hidden', borderRadius: '12px 12px 0 0', width: '100%', height: 180, background: '#222' }}>
                {kase.image_url ? (
                  <CardMedia 
                    component="img" 
                    image={kase.image_url} 
                    alt={kase.name}
                    className="case-image"
                    sx={{ 
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      transition: 'transform 0.4s ease'
                    }}
                  />
                ) : (
                  // fallback
                  <Box sx={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'linear-gradient(135deg, #7f5af0, #00cfff)'
                  }}>
                    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <rect x="8" y="20" width="48" height="28" rx="6" fill="#fff" fillOpacity="0.12" stroke="#7f5af0" strokeWidth="2"/>
                      <rect x="12" y="24" width="40" height="20" rx="4" fill="#7f5af0" fillOpacity="0.7" stroke="#00cfff" strokeWidth="2"/>
                      <rect x="20" y="32" width="8" height="8" rx="2" fill="#ffd700" stroke="#ff6b35" strokeWidth="1.5"/>
                      <rect x="36" y="32" width="8" height="8" rx="2" fill="#ffd700" stroke="#ff6b35" strokeWidth="1.5"/>
                      <rect x="28" y="40" width="8" height="4" rx="1.5" fill="#fff" fillOpacity="0.7" />
                      <rect x="8" y="16" width="48" height="8" rx="4" fill="#00cfff" fillOpacity="0.7" stroke="#7f5af0" strokeWidth="2"/>
                    </svg>
                  </Box>
                )}
                {/* Градиентная накладка */}
                <Box sx={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: '60px',
                  background: 'linear-gradient(transparent, rgba(0,0,0,0.7))',
                  pointerEvents: 'none'
                }} />
              </Box>

              {/* Контент карточки */}
              <CardContent sx={{ p: 3, position: 'relative' }}>
                <Typography 
                  variant="h6" 
                  sx={{ 
                    color: '#fff', 
                    fontWeight: 900, 
                    fontFamily: '"Druk Text Cyr", sans-serif',
                    fontSize: '1.2rem',
                    textShadow: '0 2px 4px rgba(0,0,0,0.5)',
                    mb: 1
                  }}
                >
                  {kase.name}
                </Typography>
                
                <Box sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  mt: 2
                }}>
                  <Typography 
                    className="case-price"
                    sx={{ 
                      color: '#7f5af0',
                      fontWeight: 700,
                      fontFamily: '"Druk Text Cyr", sans-serif',
                      fontSize: '1.1rem',
                      background: 'rgba(127, 90, 240, 0.1)',
                      px: 2,
                      py: 0.5,
                      borderRadius: 2,
                      border: '1px solid rgba(127, 90, 240, 0.3)',
                      transition: 'all 0.3s ease'
                    }}
                  >
                    {kase.price}
                  </Typography>
                  
                  <Box sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 0.5
                  }}>
                    <Typography sx={{ 
                      color: '#00cfff',
                      fontSize: '0.9rem',
                      fontWeight: 600
                    }}>
                      Открыть
                    </Typography>
                    <Typography sx={{ 
                      color: '#00cfff',
                      fontSize: '1.2rem',
                      animation: 'bounce 2s infinite'
                    }}>
                      →
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}
function InventoryPage() {
  return <Typography variant="h4" sx={{ fontFamily: '"Druk Text Cyr", sans-serif' }}>Инвентарь</Typography>;
}
function ProfilePage({ user, setUser }) {
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(null);
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (user) {
      setLoading(true);
      api.get(`/user_items/user/${user.id}`)
        .then(res => setInventory(res.data))
        .catch(() => setError('Ошибка загрузки инвентаря'))
        .finally(() => setLoading(false));
    }
  }, [user]);

  const handleSell = async (userItemId) => {
    setActionLoading(userItemId);
    setSuccess('');
    try {
      const res = await api.post(`/user_items/${userItemId}/sell`);
      setSuccess(`Предмет продан за ${res.data.sellPrice}!`);
      // Обновляем баланс пользователя
      const me = await api.get('/auth/me');
      setUser(me.data);
      // Удаляем предмет из инвентаря
      setInventory(inv => inv.filter(i => i.id !== userItemId));
    } catch (e) {
      setError(e.response?.data?.error || 'Ошибка продажи');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (userItemId) => {
    setActionLoading(userItemId);
    setSuccess('');
    try {
      await api.delete(`/user_items/${userItemId}`);
      setInventory(inv => inv.filter(i => i.id !== userItemId));
    } catch (e) {
      setError(e.response?.data?.error || 'Ошибка удаления');
    } finally {
      setActionLoading(null);
    }
  };

  if (!user) return <Alert severity="info" sx={{ mt: 4 }}>Войдите, чтобы просмотреть профиль и инвентарь.</Alert>;
  if (loading) return <CircularProgress sx={{ mt: 4 }} />;

  return (
    <Container>
      <Typography variant="h4" gutterBottom className="text-white" sx={{ fontFamily: '"Druk Text Cyr", sans-serif' }}>Профиль</Typography>
      <Typography className="text-white">Email: {user.email}</Typography>
      <Typography className="text-white">Баланс: {user.balance}</Typography>
      <Typography variant="h5" sx={{ mt: 3, fontFamily: '"Druk Text Cyr", sans-serif' }} className="text-white">Инвентарь</Typography>
      {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {inventory.length === 0 ? (
        <Typography sx={{ mt: 2 }} className="text-white">Инвентарь пуст</Typography>
      ) : (
        <List>
          {inventory.map(ui => (
            <ListItem key={ui.id} secondaryAction={
              <>
                <Tooltip title="Продать">
                  <span>
                    <IconButton edge="end" color="success" disabled={actionLoading === ui.id} onClick={() => handleSell(ui.id)}>
                      <MonetizationOnIcon />
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title="Удалить">
                  <span>
                    <IconButton edge="end" color="error" disabled={actionLoading === ui.id} onClick={() => handleDelete(ui.id)}>
                      <DeleteIcon />
                    </IconButton>
                  </span>
                </Tooltip>
              </>
            }>
              <ListItemAvatar>
                <Avatar src={ui.Item?.image_url} />
              </ListItemAvatar>
              <ListItemText primary={<span className="text-white">{ui.Item?.name}</span>} secondary={<span className="text-white">Редкость: {ui.Item?.rarity}</span>} />
            </ListItem>
          ))}
        </List>
      )}
    </Container>
  );
}

function AuthPage({ setUser }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (isLogin) {
        const res = await api.post('/auth/login', { email, password });
        localStorage.setItem('token', res.data.token);
        setUser(res.data.user);
        navigate('/');
      } else {
        const res = await api.post('/auth/register', { email, password });
        setIsLogin(true);
        setError('Регистрация успешна! Теперь войдите.');
      }
    } catch (e) {
      setError(e.response?.data?.error || 'Ошибка');
    }
  };

  return (
    <Container maxWidth="xs">
      <Paper sx={{ p: 3, mt: 4 }}>
        <Typography variant="h5" align="center" gutterBottom sx={{ fontFamily: '"Druk Text Cyr", sans-serif' }}>
          {isLogin ? 'Вход' : 'Регистрация'}
        </Typography>
        {error && <Alert severity={error.includes('успешна') ? 'success' : 'error'} sx={{ mb: 2 }}>{error}</Alert>}
        <Box component="form" onSubmit={handleSubmit}>
          <TextField label="Email" type="email" value={email} onChange={e => setEmail(e.target.value)} fullWidth margin="normal" required />
          <TextField label="Пароль" type="password" value={password} onChange={e => setPassword(e.target.value)} fullWidth margin="normal" required />
          <Button type="submit" variant="contained" color="primary" fullWidth sx={{ mt: 2, fontFamily: '"Druk Text Cyr", sans-serif' }}>
            {isLogin ? 'Войти' : 'Зарегистрироваться'}
          </Button>
        </Box>
        <Button onClick={() => { setIsLogin(!isLogin); setError(''); }} sx={{ mt: 2 }} fullWidth>
          {isLogin ? 'Нет аккаунта? Зарегистрироваться' : 'Уже есть аккаунт? Войти'}
        </Button>
      </Paper>
    </Container>
  );
}

function AdminCases() {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editCase, setEditCase] = useState(null);
  const [form, setForm] = useState({ name: '', price: '', image_url: '' });

  useEffect(() => {
    fetchCases();
  }, []);

  const fetchCases = () => {
    setLoading(true);
    api.get('/cases').then(res => setCases(res.data)).catch(() => setError('Ошибка загрузки')).finally(() => setLoading(false));
  };

  const handleOpen = (kase = null) => {
    setEditCase(kase);
    setForm(kase ? { name: kase.name, price: kase.price, image_url: kase.image_url || '' } : { name: '', price: '', image_url: '' });
    setOpenDialog(true);
  };
  const handleClose = () => { setOpenDialog(false); setEditCase(null); };

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSave = async () => {
    try {
      if (editCase) {
        await api.put(`/cases/${editCase.id}`, form);
      } else {
        await api.post('/cases', form);
      }
      fetchCases();
      handleClose();
    } catch {
      setError('Ошибка сохранения');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Удалить кейс?')) return;
    try {
      await api.delete(`/cases/${id}`);
      fetchCases();
    } catch {
      setError('Ошибка удаления');
    }
  };

  return (
    <Box>
      <Button variant="contained" sx={{ mb: 2, fontFamily: '"Druk Text Cyr", sans-serif' }} onClick={() => handleOpen()}>Добавить кейс</Button>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Название</TableCell>
              <TableCell>Цена</TableCell>
              <TableCell>Картинка (url)</TableCell>
              <TableCell></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {cases.map(kase => (
              <TableRow key={kase.id}>
                <TableCell>{kase.id}</TableCell>
                <TableCell>{kase.name}</TableCell>
                <TableCell>{kase.price}</TableCell>
                <TableCell>{kase.image_url}</TableCell>
                <TableCell>
                  <Button size="small" onClick={() => handleOpen(kase)}>Редактировать</Button>
                  <Button size="small" color="error" onClick={() => handleDelete(kase.id)}>Удалить</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Dialog open={openDialog} onClose={handleClose}>
        <DialogTitle>{editCase ? 'Редактировать кейс' : 'Добавить кейс'}</DialogTitle>
        <DialogContent>
          <TextField label="Название" name="name" value={form.name} onChange={handleChange} fullWidth sx={{ mb: 2 }} />
          <TextField label="Цена" name="price" value={form.price} onChange={handleChange} type="number" fullWidth sx={{ mb: 2 }} />
          <TextField label="Картинка (url)" name="image_url" value={form.image_url} onChange={handleChange} fullWidth />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Отмена</Button>
          <Button onClick={handleSave} variant="contained">Сохранить</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function AdminItems() {
  const [items, setItems] = useState([]);
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState({ name: '', type: '', rarity: '', image_url: '', case_id: '' });

  useEffect(() => {
    fetchItems();
    api.get('/cases').then(res => setCases(res.data));
  }, []);

  const fetchItems = () => {
    setLoading(true);
    api.get('/items').then(res => setItems(res.data)).catch(() => setError('Ошибка загрузки')).finally(() => setLoading(false));
  };

  const handleOpen = (item = null) => {
    setEditItem(item);
    setForm(item ? {
      name: item.name,
      type: item.type,
      rarity: item.rarity,
      image_url: item.image_url || '',
      case_id: item.case_id || ''
    } : { name: '', type: '', rarity: '', image_url: '', case_id: '' });
    setOpenDialog(true);
  };
  const handleClose = () => { setOpenDialog(false); setEditItem(null); };

  const handleChange = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const handleSave = async () => {
    try {
      if (editItem) {
        await api.put(`/items/${editItem.id}`, form);
      } else {
        await api.post('/items', form);
      }
      fetchItems();
      handleClose();
    } catch {
      setError('Ошибка сохранения');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Удалить предмет?')) return;
    try {
      await api.delete(`/items/${id}`);
      fetchItems();
    } catch {
      setError('Ошибка удаления');
    }
  };

  return (
    <Box>
      <Button variant="contained" sx={{ mb: 2, fontFamily: '"Druk Text Cyr", sans-serif' }} onClick={() => handleOpen()}>Добавить предмет</Button>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>ID</TableCell>
              <TableCell>Название</TableCell>
              <TableCell>Тип</TableCell>
              <TableCell>Редкость</TableCell>
              <TableCell>Кейс</TableCell>
              <TableCell>Картинка (url)</TableCell>
              <TableCell></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map(item => (
              <TableRow key={item.id}>
                <TableCell>{item.id}</TableCell>
                <TableCell>{item.name}</TableCell>
                <TableCell>{item.type}</TableCell>
                <TableCell>{item.rarity}</TableCell>
                <TableCell>{cases.find(c => c.id === item.case_id)?.name || ''}</TableCell>
                <TableCell>{item.image_url}</TableCell>
                <TableCell>
                  <Button size="small" onClick={() => handleOpen(item)}>Редактировать</Button>
                  <Button size="small" color="error" onClick={() => handleDelete(item.id)}>Удалить</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      <Dialog open={openDialog} onClose={handleClose}>
        <DialogTitle>{editItem ? 'Редактировать предмет' : 'Добавить предмет'}</DialogTitle>
        <DialogContent>
          <TextField label="Название" name="name" value={form.name} onChange={handleChange} fullWidth sx={{ mb: 2 }} />
          <TextField label="Тип (рыба/снаряжение)" name="type" value={form.type} onChange={handleChange} fullWidth sx={{ mb: 2 }} />
          <TextField label="Редкость (common/rare/epic/legendary)" name="rarity" value={form.rarity} onChange={handleChange} fullWidth sx={{ mb: 2 }} />
          <TextField label="Картинка (url)" name="image_url" value={form.image_url} onChange={handleChange} fullWidth sx={{ mb: 2 }} />
          <TextField select label="Кейс" name="case_id" value={form.case_id} onChange={handleChange} fullWidth>
            {cases.map(c => (
              <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Отмена</Button>
          <Button onClick={handleSave} variant="contained">Сохранить</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function AdminPage({ user }) {
  const [tab, setTab] = useState(0);
  if (!user || user.email !== 'admin@site.ru') {
    return <Alert severity="error" sx={{ mt: 4 }}>Доступ только для администратора</Alert>;
  }
  return (
    <Container>
      <Typography variant="h4" gutterBottom sx={{ fontFamily: '"Druk Text Cyr", sans-serif' }}>Админка</Typography>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab label="Кейсы" />
        <Tab label="Предметы" />
      </Tabs>
      {tab === 0 && <AdminCases />}
      {tab === 1 && <AdminItems />}
    </Container>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.get('/auth/me').then(res => setUser(res.data)).catch(() => setUser(null));
    }
  }, []);

  // Эффект скролла
  useEffect(() => {
    const handleScroll = () => {
      const isScrolled = window.scrollY > 50;
      setScrolled(isScrolled);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <>
      <AppBar 
        position="fixed" 
        sx={{
          background: scrolled 
            ? 'linear-gradient(135deg, rgba(102, 126, 234, 0.95) 0%, rgba(118, 75, 162, 0.95) 100%)'
            : 'linear-gradient(135deg, rgba(102, 126, 234, 0.8) 0%, rgba(118, 75, 162, 0.8) 100%)',
          boxShadow: scrolled 
            ? '0 4px 20px rgba(0,0,0,0.3)'
            : 'none',
          borderBottom: scrolled 
            ? '2px solid rgba(255,255,255,0.1)'
            : 'none',
          backdropFilter: scrolled ? 'blur(10px)' : 'none',
          transition: 'all 0.3s ease',
          zIndex: 1000
        }}
      >
        <Toolbar sx={{ 
          minHeight: scrolled ? '60px' : '70px',
          transition: 'all 0.3s ease'
        }}>
          {/* Логотип и название */}
          <Box sx={{ display: 'flex', alignItems: 'center', flexGrow: 1 }}>
            <Box sx={{
              width: scrolled ? 35 : 40,
              height: scrolled ? 35 : 40,
              borderRadius: '50%',
              background: 'linear-gradient(45deg, #ff6b35, #f7931e)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mr: 2,
              boxShadow: '0 0 20px rgba(255,107,53,0.5)',
              animation: 'pulse 2s infinite',
              transition: 'all 0.3s ease'
            }}>
              <Typography sx={{ 
                color: '#fff', 
                fontWeight: 'bold', 
                fontSize: scrolled ? '16px' : '18px',
                textShadow: '0 1px 2px rgba(0,0,0,0.5)',
                transition: 'all 0.3s ease'
              }}>
                🐟
              </Typography>
            </Box>
            <Link to="/" style={{ textDecoration: 'none' }}>
              <Box sx={{ cursor: 'pointer' }}>
                <Typography 
                  variant={scrolled ? "h6" : "h5"}
                  sx={{ 
                    fontWeight: 900, 
                    letterSpacing: scrolled ? 1 : 2,
                    background: 'linear-gradient(45deg, #fff, #f0f0f0)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    textShadow: '0 2px 4px rgba(0,0,0,0.3)',
                    fontFamily: '"Druk Text Cyr", "Orbitron", "Roboto", sans-serif',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'scale(1.05)',
                      filter: 'brightness(1.2)'
                    }
                  }}
                >
                  VOBLA DROP
                </Typography>
                <Typography 
                  variant="caption" 
                  sx={{ 
                    color: 'rgba(255,255,255,0.8)', 
                    fontSize: scrolled ? '8px' : '10px',
                    letterSpacing: 1,
                    textTransform: 'uppercase',
                    fontFamily: '"Druk Text Cyr", sans-serif',
                    transition: 'all 0.3s ease',
                    opacity: scrolled ? 0.7 : 1
                  }}
                >
                  Fishing Cases
                </Typography>
              </Box>
            </Link>
          </Box>

          {/* Баланс пользователя */}
          {user && (
            <Box sx={{
              background: scrolled 
                ? 'rgba(255,255,255,0.15)'
                : 'rgba(255,255,255,0.1)',
              borderRadius: 2,
              px: scrolled ? 1.5 : 2,
              py: scrolled ? 0.5 : 1,
              mr: 2,
              border: '1px solid rgba(255,255,255,0.2)',
              backdropFilter: 'blur(10px)',
              transition: 'all 0.3s ease',
              transform: scrolled ? 'scale(0.95)' : 'scale(1)'
            }}>
              <Typography sx={{ 
                color: '#fff', 
                fontWeight: 600,
                fontSize: scrolled ? '12px' : '14px',
                fontFamily: '"Druk Text Cyr", sans-serif',
                textShadow: '0 1px 2px rgba(0,0,0,0.5)',
                transition: 'all 0.3s ease'
              }}>
                💰 {user.balance}
              </Typography>
            </Box>
          )}

          {/* Навигационные кнопки */}
          <Box sx={{ display: 'flex', gap: scrolled ? 0.5 : 1 }}>
            <Button 
              component={Link} 
              to="/" 
              sx={{ 
                fontWeight: 600, 
                background: 'rgba(255,255,255,0.1)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: 2,
                px: scrolled ? 2 : 3,
                py: scrolled ? 0.5 : 1,
                fontSize: scrolled ? '12px' : '14px',
                fontFamily: '"Druk Text Cyr", sans-serif',
                backdropFilter: 'blur(10px)',
                transition: 'all 0.3s ease',
                transform: scrolled ? 'scale(0.95)' : 'scale(1)',
                '&:hover': {
                  background: 'rgba(255,255,255,0.2)',
                  transform: scrolled ? 'translateY(-1px) scale(0.95)' : 'translateY(-2px) scale(1)',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.3)'
                }
              }}
            >
              🎁 Кейсы
            </Button>
            
            <Button 
              component={Link} 
              to="/profile" 
              sx={{ 
                fontWeight: 600, 
                background: 'rgba(255,255,255,0.1)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.2)',
                borderRadius: 2,
                px: scrolled ? 2 : 3,
                py: scrolled ? 0.5 : 1,
                fontSize: scrolled ? '12px' : '14px',
                fontFamily: '"Druk Text Cyr", sans-serif',
                backdropFilter: 'blur(10px)',
                transition: 'all 0.3s ease',
                transform: scrolled ? 'scale(0.95)' : 'scale(1)',
                '&:hover': {
                  background: 'rgba(255,255,255,0.2)',
                  transform: scrolled ? 'translateY(-1px) scale(0.95)' : 'translateY(-2px) scale(1)',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.3)'
                }
              }}
            >
              👤 Профиль
            </Button>
            
            {user && user.email === 'admin@site.ru' && (
              <Button 
                component={Link} 
                to="/admin" 
                sx={{ 
                  fontWeight: 600, 
                  background: 'linear-gradient(45deg, #ff6b35, #f7931e)',
                  color: '#fff',
                  borderRadius: 2,
                  px: scrolled ? 2 : 3,
                  py: scrolled ? 0.5 : 1,
                  fontSize: scrolled ? '12px' : '14px',
                  fontFamily: '"Druk Text Cyr", sans-serif',
                  boxShadow: '0 0 15px rgba(255,107,53,0.5)',
                  transition: 'all 0.3s ease',
                  transform: scrolled ? 'scale(0.95)' : 'scale(1)',
                  '&:hover': {
                    transform: scrolled ? 'translateY(-1px) scale(0.95)' : 'translateY(-2px) scale(1)',
                    boxShadow: '0 6px 20px rgba(255,107,53,0.7)'
                  }
                }}
              >
                ⚙️ Админка
              </Button>
            )}
            
            {user ? (
              <Button 
                onClick={handleLogout} 
                sx={{ 
                  fontWeight: 600, 
                  background: 'linear-gradient(45deg, #ff4757, #ff3742)',
                  color: '#fff',
                  borderRadius: 2,
                  px: scrolled ? 2 : 3,
                  py: scrolled ? 0.5 : 1,
                  fontSize: scrolled ? '12px' : '14px',
                  fontFamily: '"Druk Text Cyr", sans-serif',
                  boxShadow: '0 0 15px rgba(255,71,87,0.5)',
                  transition: 'all 0.3s ease',
                  transform: scrolled ? 'scale(0.95)' : 'scale(1)',
                  '&:hover': {
                    transform: scrolled ? 'translateY(-1px) scale(0.95)' : 'translateY(-2px) scale(1)',
                    boxShadow: '0 6px 20px rgba(255,71,87,0.7)'
                  }
                }}
              >
                🚪 Выйти
              </Button>
            ) : (
              <Button 
                component={Link} 
                to="/auth" 
                sx={{ 
                  fontWeight: 600, 
                  background: 'linear-gradient(45deg, #2ed573, #1e90ff)',
                  color: '#fff',
                  borderRadius: 2,
                  px: scrolled ? 2 : 3,
                  py: scrolled ? 0.5 : 1,
                  fontSize: scrolled ? '12px' : '14px',
                  fontFamily: '"Druk Text Cyr", sans-serif',
                  boxShadow: '0 0 15px rgba(46,213,115,0.5)',
                  transition: 'all 0.3s ease',
                  transform: scrolled ? 'scale(0.95)' : 'scale(1)',
                  '&:hover': {
                    transform: scrolled ? 'translateY(-1px) scale(0.95)' : 'translateY(-2px) scale(1)',
                    boxShadow: '0 6px 20px rgba(46,213,115,0.7)'
                  }
                }}
              >
                🔑 Вход
              </Button>
            )}
          </Box>
        </Toolbar>
      </AppBar>
      
      <style>
        {`
          @keyframes pulse {
            0% { transform: scale(1); }
            50% { transform: scale(1.05); }
            100% { transform: scale(1); }
          }
          
          @keyframes float {
            0%, 100% { transform: translateY(0px) rotate(-15deg); }
            50% { transform: translateY(-20px) rotate(-10deg); }
          }
          
          @keyframes swing {
            0%, 100% { transform: rotate(45deg); }
            50% { transform: rotate(55deg); }
          }
          
          @keyframes swim {
            0% { transform: translateX(-100px); }
            100% { transform: translateX(calc(100vw + 100px)); }
          }
        `}
      </style>
      
      {/* Отступ для фиксированной шапки */}
      <Box sx={{ height: '70px' }} />
      
      {/* Декоративные элементы фона */}
      <Box sx={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 1,
        overflow: 'hidden'
      }}>
        {/* Рыба слева */}
        <Box sx={{
          position: 'absolute',
          left: '5%',
          top: '20%',
          transform: 'rotate(-15deg)',
          animation: 'float 6s ease-in-out infinite',
          opacity: 0.1
        }}>
          <svg xmlns="http://www.w3.org/2000/svg" version="1.0" width="120" height="80" viewBox="0 0 1280.000000 710.000000" preserveAspectRatio="xMidYMid meet">
            <metadata>
              Created by potrace 1.15, written by Peter Selinger 2001-2017
            </metadata>
            <g transform="translate(0.000000,710.000000) scale(0.100000,-0.100000)" fill="#4fc3f7" stroke="#1976d2" strokeWidth="2">
              <path d="M5295 7089 c-118 -14 -305 -54 -441 -93 -250 -72 -592 -209 -664 -266 -66 -52 -140 -147 -249 -319 -57 -89 -113 -168 -125 -175 -11 -7 -115 -66 -231 -131 -512 -288 -842 -496 -1190 -749 -110 -80 -264 -187 -343 -238 -79 -51 -234 -157 -345 -235 -214 -151 -320 -210 -535 -297 -73 -30 -159 -69 -190 -88 -94 -55 -282 -252 -433 -453 -74 -99 -172 -220 -219 -270 -127 -134 -133 -144 -124 -211 l6 -55 -48 -42 c-152 -131 -186 -181 -148 -217 11 -10 93 -57 184 -105 117 -62 209 -120 317 -201 83 -63 155 -118 158 -124 3 -5 -40 20 -97 56 -298 189 -373 228 -442 228 -41 0 -53 -5 -72 -27 -29 -34 -44 -84 -50 -167 -8 -93 20 -144 97 -182 71 -34 118 -101 154 -218 52 -169 48 -163 168 -271 252 -227 440 -353 982 -656 579 -325 1149 -583 1561 -708 62 -19 211 -57 331 -85 362 -84 532 -128 648 -165 218 -72 672 -259 885 -365 289 -144 388 -180 535 -194 55 -6 67 -3 133 29 105 50 113 49 256 -37 93 -56 125 -64 200 -48 179 37 386 223 386 347 0 24 -13 76 -30 118 -41 104 -40 144 5 184 117 102 351 156 645 149 l155 -4 200 -66 c479 -160 746 -216 1390 -294 370 -45 650 -55 806 -30 217 36 553 173 714 293 103 76 193 176 239 262 109 208 84 475 -76 810 -50 106 -104 171 -218 264 l-45 37 50 -21 c608 -259 1015 -396 1372 -461 136 -24 403 -29 538 -9 384 55 601 208 676 474 20 71 23 104 23 252 1 364 -33 499 -222 905 -213 459 -231 531 -232 935 0 116 -5 239 -10 275 -8 59 -78 298 -128 440 -69 196 -170 313 -298 341 -111 25 -204 -31 -357 -213 -53 -64 -142 -158 -199 -210 -56 -51 -149 -137 -207 -192 -264 -246 -438 -334 -793 -402 -71 -14 -444 -35 -453 -26 -1 2 1 20 6 40 35 157 53 347 53 552 l0 215 -46 176 c-81 308 -206 605 -352 836 -83 133 -273 387 -369 495 -133 149 -283 254 -421 293 -79 23 -228 17 -310 -13 -169 -62 -269 -154 -434 -407 -186 -283 -249 -355 -310 -355 -40 0 -484 181 -656 267 -156 78 -163 84 -176 150 -24 113 -49 164 -119 236 -183 190 -556 355 -955 423 -112 19 -402 26 -511 13z"/>
            </g>
          </svg>
        </Box>
        
        {/* Рыба слева внизу */}
        <Box sx={{
          position: 'absolute',
          left: '8%',
          bottom: '25%',
          transform: 'rotate(25deg)',
          animation: 'float 8s ease-in-out infinite reverse',
          opacity: 0.08
        }}>
          <svg xmlns="http://www.w3.org/2000/svg" version="1.0" width="100" height="60" viewBox="0 0 1050.000000 1280.000000" preserveAspectRatio="xMidYMid meet">
            <metadata>
              Created by potrace 1.15, written by Peter Selinger 2001-2017
            </metadata>
            <g transform="translate(0.000000,1280.000000) scale(0.100000,-0.100000)" fill="#ab47bc" stroke="#7b1fa2" strokeWidth="2">
              <path d="M2182 12773 c69 -72 149 -322 187 -591 63 -435 49 -927 -32 -1143 -13 -35 -50 -114 -81 -176 -179 -358 -258 -681 -241 -985 34 -608 415 -1153 1143 -1635 61 -41 112 -76 112 -78 0 -9 -80 -45 -98 -45 -43 0 -125 33 -198 81 -97 63 -212 155 -464 369 -400 341 -606 503 -825 650 -490 328 -1061 535 -1375 500 -107 -12 -127 -22 -139 -67 -21 -81 -62 -311 -91 -510 -101 -703 -102 -1259 -5 -1818 65 -376 67 -641 9 -1244 -47 -490 -44 -801 11 -1076 23 -116 85 -324 105 -355 8 -12 40 -15 192 -14 228 1 378 22 598 86 386 111 783 338 1205 689 110 91 479 457 703 695 117 126 149 155 187 167 24 9 47 12 50 7 13 -21 -39 -220 -285 -1090 -275 -975 -280 -991 -480 -1920 -104 -485 -128 -605 -169 -835 -112 -633 -137 -1121 -71 -1429 25 -121 54 -201 71 -200 8 1 64 36 124 79 179 126 474 320 643 421 229 138 392 218 518 255 127 36 195 69 398 191 483 291 1279 875 1648 1211 l88 80 177 1 c145 2 197 7 277 25 249 57 488 174 709 345 44 33 91 70 106 81 61 47 -84 -120 -244 -281 -192 -192 -305 -291 -591 -515 -184 -145 -341 -281 -539 -467 -90 -85 -84 -85 20 -2 137 111 276 211 422 306 223 146 472 340 676 526 53 50 97 88 97 85 0 -11 -134 -175 -233 -286 -179 -200 -338 -335 -617 -521 -190 -127 -361 -251 -725 -525 -361 -273 -447 -335 -578 -416 -159 -99 -250 -134 -1172 -449 -855 -292 -1416 -505 -1790 -680 -125 -58 -337 -171 -332 -177 2 -2 24 4 48 13 24 9 145 51 269 94 224 78 441 154 830 290 113 40 268 94 345 120 127 44 350 122 665 232 63 22 126 43 140 48 20 7 493 169 659 227 141 48 495 225 811 404 118 67 306 168 417 225 554 284 983 585 1379 967 199 192 436 476 560 672 26 41 49 73 52 70 2 -2 -34 -82 -80 -177 -184 -377 -373 -633 -709 -963 -464 -455 -1061 -868 -1925 -1330 -542 -291 -1338 -661 -1966 -915 -117 -48 -136 -62 -42 -31 1486 487 2757 1095 3634 1740 411 302 773 648 1022 977 194 256 331 509 415 766 42 129 39 126 414 594 496 619 521 657 708 1075 49 109 57 121 154 220 254 259 1050 1295 1202 1564 15 28 57 92 92 143 85 123 123 196 123 239 0 43 -25 99 -56 121 l-22 17 26 28 c53 55 29 132 -72 233 -57 57 -124 103 -571 394 -234 152 -294 204 -433 380 -522 659 -965 1115 -1399 1443 -601 452 -1527 922 -2504 1271 -242 86 -303 109 -479 184 -423 180 -1119 514 -1988 954 -315 159 -635 319 -710 354 -119 56 -133 61 -110 37z m-1862 -3104 c15 -5 2 -6 -35 -2 -33 3 -67 10 -75 14 -17 11 70 1 110 -12z"/>
            </g>
          </svg>
        </Box>
        
        {/* Удочка справа */}
        <Box sx={{
          position: 'absolute',
          right: '8%',
          top: '15%',
          transform: 'rotate(45deg)',
          animation: 'swing 10s ease-in-out infinite',
          opacity: 0.12
        }}>
          <svg width="80" height="200" viewBox="0 0 80 200" fill="none">
            {/* Удилище */}
            <path d="M40 180 L40 20" stroke="#8d6e63" strokeWidth="3" fill="none"/>
            <path d="M40 180 L40 20" stroke="#5d4037" strokeWidth="1" fill="none" strokeDasharray="5,5"/>
            {/* Катушка */}
            <circle cx="40" cy="160" r="15" fill="#424242" stroke="#212121" strokeWidth="2"/>
            <circle cx="40" cy="160" r="8" fill="#616161"/>
            {/* Леска */}
            <path d="M40 20 Q60 40 40 60 Q20 80 40 100" stroke="#e0e0e0" strokeWidth="1" fill="none"/>
            {/* Крючок */}
            <path d="M40 100 L35 110 Q40 115 45 110 L40 100" stroke="#ffd700" strokeWidth="2" fill="none"/>
          </svg>
        </Box>
        
        {/* Удочка справа внизу */}
        <Box sx={{
          position: 'absolute',
          right: '12%',
          bottom: '20%',
          transform: 'rotate(-30deg)',
          animation: 'swing 12s ease-in-out infinite reverse',
          opacity: 0.1
        }}>
          <svg width="60" height="150" viewBox="0 0 60 150" fill="none">
            {/* Удилище */}
            <path d="M30 130 L30 10" stroke="#6d4c41" strokeWidth="2" fill="none"/>
            <path d="M30 130 L30 10" stroke="#4e342e" strokeWidth="0.5" fill="none" strokeDasharray="3,3"/>
            {/* Катушка */}
            <circle cx="30" cy="110" r="12" fill="#424242" stroke="#212121" strokeWidth="1.5"/>
            <circle cx="30" cy="110" r="6" fill="#616161"/>
            {/* Леска */}
            <path d="M30 10 Q45 25 30 40 Q15 55 30 70" stroke="#f5f5f5" strokeWidth="0.8" fill="none"/>
            {/* Крючок */}
            <path d="M30 70 L26 78 Q30 82 34 78 L30 70" stroke="#ffc107" strokeWidth="1.5" fill="none"/>
          </svg>
        </Box>
        
        {/* Маленькие рыбки для атмосферы */}
        <Box sx={{
          position: 'absolute',
          left: '15%',
          top: '60%',
          animation: 'swim 15s linear infinite',
          opacity: 0.06
        }}>
          <svg xmlns="http://www.w3.org/2000/svg" version="1.0" width="80" height="60" viewBox="0 0 1280.000000 955.000000" preserveAspectRatio="xMidYMid meet">
            <metadata>
              Created by potrace 1.15, written by Peter Selinger 2001-2017
            </metadata>
            <g transform="translate(0.000000,955.000000) scale(0.100000,-0.100000)" fill="#ffd700" stroke="#f57f17" strokeWidth="1">
              <path d="M3002 8910 c-40 -4 -80 -11 -90 -15 -9 -4 -35 -11 -57 -16 -22 -4 -87 -27 -145 -50 -89 -37 -114 -52 -162 -102 -40 -40 -58 -66 -58 -83 0 -14 -7 -32 -15 -40 -8 -9 -15 -24 -15 -34 0 -11 -7 -23 -16 -28 -11 -6 -15 -17 -11 -31 3 -12 0 -24 -7 -29 -23 -13 -113 -187 -120 -228 -8 -56 2 -104 23 -105 9 -1 0 -5 -19 -8 -24 -5 -57 0 -105 16 -38 12 -119 38 -180 57 -60 19 -137 46 -170 60 -33 14 -70 26 -81 26 -33 0 -68 -43 -99 -121 -26 -66 -28 -83 -28 -208 -1 -188 27 -297 96 -386 22 -27 43 -51 47 -53 5 -2 32 9 61 24 35 17 93 67 168 141 115 116 183 169 256 199 l40 16 -21 -23 c-12 -13 -24 -42 -27 -64 -19 -134 -19 -141 -2 -185 16 -46 39 -121 54 -177 14 -54 84 -183 117 -217 23 -24 56 -41 118 -61 79 -26 95 -27 184 -22 141 9 327 72 492 167 58 34 77 39 175 49 161 17 224 30 281 56 65 29 188 111 281 188 83 68 160 97 258 97 82 0 95 6 95 40 0 20 6 31 20 35 11 3 20 12 20 19 0 17 -38 65 -70 90 -48 38 -102 101 -128 151 -25 46 -27 60 -28 176 -1 149 -8 166 -97 235 -31 25 -66 62 -76 83 -11 21 -27 44 -36 51 -10 8 -34 40 -56 71 -84 125 -190 176 -444 218 -141 23 -320 32 -423 21z"/>
            </g>
          </svg>
        </Box>
        
        <Box sx={{
          position: 'absolute',
          right: '25%',
          top: '70%',
          animation: 'swim 18s linear infinite reverse',
          opacity: 0.05
        }}>
          <svg xmlns="http://www.w3.org/2000/svg" version="1.0" width="70" height="50" viewBox="0 0 1280.000000 955.000000" preserveAspectRatio="xMidYMid meet">
            <metadata>
              Created by potrace 1.15, written by Peter Selinger 2001-2017
            </metadata>
            <g transform="translate(0.000000,955.000000) scale(0.100000,-0.100000)" fill="#4fc3f7" stroke="#1976d2" strokeWidth="1">
              <path d="M6475 8100 c-49 -4 -103 -13 -118 -19 -16 -6 -44 -11 -63 -11 -19 0 -55 -11 -80 -25 -25 -14 -50 -25 -56 -25 -6 0 -45 -12 -87 -27 -61 -23 -88 -40 -143 -92 -55 -53 -68 -71 -68 -96 0 -19 -7 -35 -20 -43 -11 -7 -20 -23 -20 -37 0 -14 -8 -29 -20 -35 -15 -8 -19 -17 -14 -35 4 -17 1 -27 -9 -31 -9 -3 -26 -26 -37 -50 -12 -24 -26 -44 -31 -44 -5 0 -9 -6 -9 -13 0 -7 -11 -29 -25 -48 -57 -76 -71 -227 -21 -230 11 -1 3 -5 -19 -10 -33 -7 -56 -3 -125 21 -47 16 -139 45 -205 66 -66 20 -145 50 -175 65 -90 44 -135 53 -169 33 -48 -28 -93 -119 -117 -238 -9 -47 -10 -74 -3 -87 6 -13 6 -25 -1 -38 -23 -44 -3 -227 39 -346 17 -49 96 -165 112 -165 5 0 34 10 66 22 46 17 80 42 159 117 176 167 304 260 379 276 l30 6 -27 -21 c-22 -17 -28 -30 -28 -61 0 -22 -5 -50 -12 -62 -20 -38 -14 -157 11 -202 11 -22 21 -52 21 -68 0 -15 6 -40 14 -55 7 -15 16 -42 20 -61 8 -43 61 -153 100 -210 36 -50 95 -84 201 -113 186 -52 467 10 785 173 73 38 79 39 225 49 163 10 243 26 327 63 65 29 234 138 338 217 62 48 87 60 147 74 40 9 107 16 150 16 84 0 103 9 103 46 0 12 11 29 25 38 25 16 25 17 9 49 -9 18 -52 65 -95 105 -61 57 -86 89 -114 145 -39 80 -44 128 -31 272 7 77 7 81 -21 121 -15 23 -56 65 -90 93 -35 28 -70 66 -79 84 -9 17 -33 52 -54 77 -20 25 -46 61 -58 81 -12 20 -44 57 -71 82 -130 121 -357 182 -791 211 -36 2 -105 1 -155 -4z"/>
            </g>
          </svg>
        </Box>
      </Box>
      
      <style>
        {`
          @keyframes pulse {
            0% { transform: scale(1); }
            50% { transform: scale(1.05); }
            100% { transform: scale(1); }
          }
          
          @keyframes float {
            0%, 100% { transform: translateY(0px) rotate(-15deg); }
            50% { transform: translateY(-20px) rotate(-10deg); }
          }
          
          @keyframes swing {
            0%, 100% { transform: rotate(45deg); }
            50% { transform: rotate(55deg); }
          }
          
          @keyframes swim {
            0% { transform: translateX(-100px); }
            100% { transform: translateX(calc(100vw + 100px)); }
          }
        `}
      </style>
      
      <Container sx={{ mt: 4 }}>
        <Routes>
          <Route path="/" element={<CasesPage user={user} setUser={setUser} />} />
          <Route path="/case/:id" element={<CasePage user={user} setUser={setUser} />} />
          <Route path="/profile" element={<ProfilePage user={user} setUser={setUser} />} />
          <Route path="/auth" element={<AuthPage setUser={setUser} />} />
          <Route path="/admin" element={<AdminPage user={user} />} />
        </Routes>
      </Container>
    </>
  );
}

export default App;
