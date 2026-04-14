const axios = require('axios');

axios.post('http://localhost:5000/api/auth/register', {
  username: 'SuperAdmin',
  email: 'admin42@fanclash.gg',
  password: 'Admin@1234'
})
.then(res => {
  console.log('Success:', res.data);
  process.exit(0);
})
.catch(e => {
  console.error('Error:', e.response ? e.response.data : e.message);
  process.exit(1);
});
