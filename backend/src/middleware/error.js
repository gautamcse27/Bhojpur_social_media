export function notFound(req,res){ res.status(404).json({message:'API route not found'}); }
export function errorHandler(err,req,res,next){
  console.error(err);
  if (err.code === '23505') return res.status(409).json({message:'यह रिकॉर्ड पहले से मौजूद है'});
  if (err.code === '23503') return res.status(400).json({message:'चुना गया विभाग/क्षेत्र मान्य नहीं है'});
  if (err.name === 'MulterError') return res.status(400).json({message:err.message});
  res.status(err.status || 500).json({message:process.env.NODE_ENV==='production'?'Internal server error':err.message || 'Server error'});
}
