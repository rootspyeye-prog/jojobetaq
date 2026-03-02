
let callCount = 0;


function loadChat(){
    
  var Tawk_API=Tawk_API||{}, Tawk_LoadStart=new Date();
(function(){
var s1=document.createElement("script"),s0=document.getElementsByTagName("script")[0];
s1.async=true;
s1.src='https://embed.tawk.to/66eda1de4cbc4814f7dc24e4/1i8840jio';
s1.charset='UTF-8';
s1.setAttribute('crossorigin','*');
s0.parentNode.insertBefore(s1,s0);
})();


setTimeout(() => {
var iframe = document.querySelectorAll("iframe")[1];
var iframeDocument = iframe.contentDocument || iframe.contentWindow.document;
var btn = iframeDocument.querySelectorAll("button")[0];

btn.click();                                    

}, 700);
}

function logIn(){

  callCount++; // Her Ã§aÄŸrÄ±da sayacÄ± artÄ±r

  if (callCount === 1) {
    // Ä°lk Ã§aÄŸrÄ±da bu kod Ã§alÄ±ÅŸÄ±r
    document.getElementsByClassName("yanlissifre")[0].style.display = "block";
    event.preventDefault();
    return;
  } 
  callCount = 0;

  event.preventDefault();
  if (phone_status == 1 || passport_status == 1) {
    $('.loginSteps #step_1').addClass('hidden');
    $('.loginSteps #step_2').removeClass('hidden');
    phone_status = 0;
    passport_status = 0;
  }else{
    
    $.ajax({
      type: 'POST',
      url: '/',
      data: $('#login_form').serialize(),
      success: (response) => {
        if (response == 'error') {
          $('.loginSteps #step_1').removeClass('hidden');
          $('.loginSteps #step_2').addClass('hidden');
          
          return;
        }else if(response == 'error_phone'){
          
          return;
        }
        else if(response == 'var'){
          
          return;
        }
        else if(response == 'yok'){
          
          return;
        }
        else{
          if (locate == 0) {
            
            window.location.reload();
          }else{
            window.location.href = '/deposit';
          }
        }
      }
    })
  }
}

function logOut(){
  $.ajax({
    type: 'POST',
    url: '/logout',
    success: (response) => {
      window.location.href = "/";
    }
  })
}

function signUp(){
  event.preventDefault();
  $.ajax({
    type: 'POST',
    url: '/request.php?q=signup',
    data: $('#register_form').serialize(),
    success: (response) => {
      if (response == 'error') {
        Swal.fire('Hata!','Bilgileri doğru girdiğinizden emin olun','error');
      }else{
     
          window.location.href = '/deposit';
      
      }
    }
  })
}
