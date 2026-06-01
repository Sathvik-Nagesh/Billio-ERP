import QRCode from 'qrcode';

/**
 * Generates a UPI Payment QR Code
 */
export async function generateUPIQR(upiId: string, amount: number, schoolName: string, description?: string): Promise<string> {
  if (!upiId) return '';
  
  const encodedName = encodeURIComponent(schoolName);
  const encodedDesc = encodeURIComponent(description || `Fee Payment to ${schoolName}`);
  
  // Format: upi://pay?pa={upiId}&pn={name}&am={amount}&tn={description}&cu=INR
  let url = `upi://pay?pa=${upiId}&pn=${encodedName}&cu=INR`;
  if (amount > 0) {
    url += `&am=${amount}`;
  }
  if (description) {
    url += `&tn=${encodedDesc}`;
  }

  try {
    return await QRCode.toDataURL(url, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 150,
      color: {
        dark: '#000000',
        light: '#ffffff'
      }
    });
  } catch (err) {
    console.error('Error generating UPI QR code:', err);
    return '';
  }
}

/**
 * Generates a Student ID QR Code (encodes student info as JSON)
 */
export async function generateStudentQR(student: any): Promise<string> {
  if (!student || !student.admission_number) return '';
  
  const payload = JSON.stringify({
    type: "ID",
    adm: student.admission_number,
    name: student.name,
    contact: student.parent_mobile || '',
    blood: student.blood_group || ''
  });

  try {
    return await QRCode.toDataURL(payload, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 200,
      color: {
        dark: '#000000',
        light: '#ffffff'
      }
    });
  } catch (err) {
    console.error('Error generating Student QR code:', err);
    return '';
  }
}
